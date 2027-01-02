import {zapytaj as pytanie} from './pytanie.mjs'
import {naEkran,zdania} from './polski.mjs'
import {share} from './design3/share.mjs'
import {celTygodnia} from '/cele.mjs'
import {prosbaOZgode} from '/odczucia.mjs'
import {pusty} from '/signature.mjs'
import {szkicPol,zbierz} from '/szkic-pol.mjs'
import {oddaj as oddajOchrone} from './ochrona-urzadzenia.mjs'
// Miejsce, które „Sprawdź teraz” czyta od nowa po chwilowej przerwie w sieci.
let tutaj=pokaz
// Tylko losowe klucze w historii. Funkcje odczytu żyją do zmiany roli lub sesji.
// Żadnej kopii DOM, wyników, formularzy, poleceń zapisu ani treści rozmów.
const powroty=new Map()
function zapamietajWidok(otworz){
  if(lokalny||root.pf||!sesja||!globalThis.history?.pushState)return
  const klucz=crypto.randomUUID()
  if(!powroty.size){
    const dom=crypto.randomUUID()
    history.replaceState({one:dom},'')
    powroty.set(dom,pokaz)
  }
  history.pushState({one:klucz},'')
  powroty.set(klucz,otworz)
  if(powroty.size>40)powroty.delete(powroty.keys().next().value)
}
globalThis.addEventListener?.('popstate',e=>{
  if(schowek||ukryty||!sesja||lokalny||root.pf||!powroty.size)return
  const nr=generacja,klucz=e.state?.one
  const wroc=()=>{
    if(nr!==generacja||history.state?.one!==klucz)return
    if(blokada){setTimeout(wroc,60);return}
    wykonaj(async()=>{
      const ten=await tenSamDostep(true)
      if(ten===null&&wlasnyWidok())return OSTATNI
      if(!ten)return pokaz()
      if(nr===generacja)await (powroty.get(klucz)??pokaz)()
    })
  }
  wroc()
})
async function sekcja(typ,cel=null,od=null,wroc=false,pytanie=null,filtrTablicy=null,dodatki={}){
  const {widok}=await import('/widok.mjs')
  async function uruchom(nazwa,d){
    const a=await api('wlasne')
    const stan=await api('seria')
    const i=stan.dzien
    if(stan.data!==d.data||stan.wersja!==d.tydzien.wersja||
       a.plan.some((t,j)=>t!==d.tydzien.plan[j])||
       (nazwa==='Mobilność'&&(a.plan[i]!=='Mobilność'||stan.serie[i]!==d.tydzien.serie[i])))throw Error('409')
    await pokazModul(nazwa,a,stan,i,d.tydzien.biegowy)
  }
  // Dotychczasowy ekran działa, dopóki następny nie jest gotowy. Zamykany wcześniej znikał na czas wczytywania, a po nieudanym odczycie zostawał martwy.
  // Rozmowa z Wiesławem otwierana na nowo ma jeden mikrofon i jeden głos, więc najpierw kończy poprzednią.
  const stary=root.pf&&typ!=='Wiesław'?otwarty:null,nowy=new AbortController()
  if(!stary)zamknijModul()
  otwarty=nowy
  tutaj=()=>sekcja(typ,cel,od,true,null,filtrTablicy,dodatki)
  if(!wroc)zapamietajWidok(tutaj)
  root.zapamietajWidok=zapamietajWidok
  const rysuj=ekran=>widok(typ,cel,{...dodatki,root:ekran,pytanie,el,przycisk,lista,api,pokaz,wykonaj,uruchom,sygnal:otwarty.signal,od,generator:generatorPlanu,doWorld,studio:maStudioOs&&'studio' in root.dataset?studioOs:null},filtrTablicy)
  if(!root.pf)return rysuj(root)
  const zamknijStary=()=>{stary?.abort()}
  nowy.signal.addEventListener('abort',zamknijStary)
  try{
    const wynik=await root.pf.montuj(typ,rysuj)
    zamknijStary()
    root.classList.remove('modul')
    return wynik
  }catch(e){
    if(otwarty===nowy){
      nowy.signal.removeEventListener('abort',zamknijStary)
      nowy.abort()
      otwarty=stary
    }
    throw e
  }
}
// World otwarty z innego miejsca niż ekran startowy („Dziś”, rozmowa z Wiesławem) dostaje ten sam plan dnia.
// Co wydarzyło się w World podczas ostatniej wizyty. Ekran startowy pokazuje to raz, od razu po powrocie, i zapomina.
let zWorld=null,glosWorld=null
async function doWorld(){
  const a=await api('wlasne',{tydzien:true}),stan=await api('seria'),{tydzien}=await api('dzien')
  await pokazModul('World',a,stan,undefined,tydzien.biegowy)
}
// Wspólny start w World. Serwer włącza go tylko w laboratorium (moduly.mjs).
const maArene=globalThis.document?.documentElement?.hasAttribute('data-atlas')??false
let startAreny=null
// Studio OS: obiekt, rezerwacje i centrum właściciela. Osobny moduł, wczytywany dopiero po wejściu.
const maStudioOs=globalThis.document?.documentElement?.hasAttribute('data-studio-os')??false
async function studioOs(){
  zamknijModul()
  otwarty=new AbortController()
  tutaj=studioOs
  await (await import('/studio/widok.mjs')).studioOs({root,el,przycisk,api,pokaz,sygnal:otwarty.signal,tutaj:f=>{tutaj=f},
    rozmowa:document.documentElement.hasAttribute('data-czeslaw')&&['zawodnik','trener','wlasciciel','pracownik'].includes(root.dataset.rola)?()=>sekcja('Wiesław'):null},{operator:root.dataset.rola==='operator'})
}
let otwarty
function zamknijModul(){
  otwarty?.abort()
  otwarty=null
  root.classList.remove('modul')
}
const czyWorld=nazwa=>nazwa==='World'
async function pokazModul(nazwa,a,postep,dzien,datowane){
  zamknijModul()
  const sterowanie=new AbortController()
  otwarty=sterowanie
  const sygnal=sterowanie.signal
  tutaj=pokaz
  root.replaceChildren()
  root.dataset.ekran=nazwa
  root.classList.add('modul')
  // Okno modułu zaczyna się od góry, także gdy wejście było niżej na stronie.
  globalThis.scrollTo?.({top:0})
  const gora=el(root,'div','','wiersz')
  const wroc=()=>wykonaj(pokaz)
  przycisk(gora,'Wróć do tygodnia',pokaz)
  el(gora,'small',a.nazwa+' · '+nazwa+(beta?'':' · dane testowe'))
  const {LABORATORIUM,zamkniety,ZAMKNIETY}=lokalny?{}:await import('./laboratorium.mjs')
  if(sygnal.aborted)return
  if(zamkniety?.(nazwa==='Mobilność'?'Ćwiczenia mobilności':nazwa)){
    el(root,'p',ZAMKNIETY,'uwaga')
    return
  }
  if(nazwa==='Mobilność'){
    const panel=el(root,'section','','prowadzenie')
    el(panel,'small',(zamkniety?.('Wiesław prowadzi ćwiczenia')?'Ćwiczenia':'Wiesław')+' · bez kamery')
    const {prowadz}=await import('/prowadzenie.mjs')
    const pomoc=lokalny?(await import('./asysta.mjs')).asysta:null
    if(!sygnal.aborted)prowadz({kontener:panel,el,postep,lokalny,pomoc,dzien,zapisz:q=>api('krok',q),zamknij:wroc,sygnal})
    return
  }
  if(LABORATORIUM?.[nazwa]){
    const o=el(root,'section','','uwaga')
    el(o,'b',czyWorld(nazwa)?'World · wynik wirtualny':'Pokaz · dane przykładowe')
    el(o,'p',LABORATORIUM[nazwa])
  }
  const gra=czyWorld(nazwa)
  const tydzien=nazwa==='Kalendarz'
  let biegi
  if(tydzien){
    const d=await api('dzien')
    if(sygnal.aborted)return
    if(d.data!==postep.data||d.tydzien.wersja!==postep.wersja||d.tydzien.plan.some((t,i)=>t!==a.plan[i]))throw Error('409')
    const {planKalendarza}=await import('./odcinki.mjs')
    if(sygnal.aborted)return
    biegi=d.tydzien.biegowy.map(lista=>lista.map(planKalendarza))
  }
  const opis=el(root,'p',gra?LABORATORIUM?.World?'':'Tylko wirtualne punkty. Bez kilometrów sportowych i charytatywnych.':
    tydzien?'Plan zatwierdzony · dystanse zaplanowane przez trenera. Tylko odczyt.':
    'Osobne dane demonstracyjne Next. Kamera, mikrofon i połączenia zewnętrzne są wyłączone.')
  opis.setAttribute('role','status')
  const okno=el(root,'iframe'),motyw=document.querySelector('#ds-jasny')
  okno.title=nazwa
  okno.setAttribute('sandbox','allow-scripts')
  if(gra){
    // Najpierw gra, pod nią wyjaśnienie i stan zapisu. Przycisk „Rozpocznij” mieści się dzięki temu na ekranie.
    root.append(...root.querySelectorAll(':scope>.uwaga'),opis)
    if(okno.requestFullscreen)przycisk(gora,'Pełny ekran',()=>okno.requestFullscreen().catch(()=>'Przeglądarka nie pozwoliła na pełny ekran. Spróbuj klawiszem F11.')).classList.add('na-koniec')
  }
  if(gra){
    zWorld=null
    if(glosWorld?.sesja!==sesja)glosWorld=null
  }
  const strona=gra?'/world/index.html':tydzien?'/tydzien.html':'/next.html'
  const sprawdz=await fetch(strona,{method:'HEAD',signal:sygnal})
  if(!sprawdz.ok){
    okno.remove()
    opis.textContent=ZAMKNIETY??'Brak zgodnej wersji modułu.'
    return
  }
  // Wyniki idą po kolei. Zerwane połączenie żadnego nie gubi: ten sam zapis, z tym samym numerem, czeka na odpowiedź serwera.
  let kolejnosc=0,poprzedni=Promise.resolve()
  function stanWyniku(nr,stan){
    if(!sygnal.aborted&&sesja===aktualna&&okno.isConnected)okno.contentWindow?.postMessage({typ:'stanWynikuWorld',nr,stan},'*')
  }
  async function zapiszWynik(q,raport){
    do{
      try{
        const r=await api('wynikGry',q)
        if(sesja!==aktualna)return
        zWorld={wykonanie:raport,odcinki:(zWorld?.odcinki??0)+1,metry:(zWorld?.metry??0)+r.metry,punkty:(zWorld?.punkty??0)+r.punkty,zrodlo:q.zrodlo}
        if(sygnal.aborted)return
        stanWyniku(q.nr,'ok')
        opis.textContent='Wynik wirtualny zapisany · '+r.punkty+' pkt · '+r.metry+' m'
        share(opis,'World · wynik wirtualny',[['Wirtualnie',r.metry+' m'],['Punkty',String(r.punkty)]],'gory')
        return
      }catch(e){
        if(!brakSieci(e)&&!przerwa(e.message)){stanWyniku(q.nr,'brak');opis.textContent='Nie potwierdzono wyniku gry. Sprawdź profil.';return}
        stanWyniku(q.nr,'czeka')
        opis.textContent='Nie ma połączenia. Wynik '+q.metry+' m zapisze się, gdy wróci. Zostań na tym ekranie.'
        await new Promise(ok=>setTimeout(ok,2500))
      }
    }while(!sygnal.aborted&&sesja===aktualna)
  }
  const kanal=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
  const aktualna=sesja
  // Projekcja już odebranego widoku. Żadnego kodu pokoju ani identyfikatora sesji.
  let wykonanie=null
  const krok=gra?el(root,'div','','cel-world'):null
  if(krok){krok.hidden=true;okno.after(krok)}
  // Cele pozostają w panelu. Z ramki przychodzi tylko numer odcinka.
  const cele=[]
  if(gra)for(const w of datowane?.[postep.dzien]??[]){
    for(const o of w.odcinki??(w.metry?[{rodzaj:w.typ}]:[])){
      for(let i=0;i<(o.powtorzenia??1);i++){
        if(i&&(o.przerwa||o.truchtSek||o.postojSek))cele.push(o.postojSek?'Postój':'Trucht')
        const tempo=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
        cele.push([o.rodzaj,o.tempo&&tempo(o.tempo)+(o.tempoDo?'–'+tempo(o.tempoDo):'')+'/km',
          o.strefa&&'Z'+o.strefa,o.kadencja&&o.kadencja+' kroków/min'].filter(Boolean).join(' · '))
      }
    }
  }
  let kolejkaStadionu=Promise.resolve()
  let wydano=0,przyjeto=0
  function obrazAreny(r,n){
    if(n<=przyjeto||sygnal.aborted||sesja!==aktualna||!okno.isConnected)return
    przyjeto=n
    const tor=r?.moj&&Array.isArray(r.tor)?r.tor.map(({nr,m,studio,brak,czas})=>({nr,m,studio,brak,czas})):[]
    okno.contentWindow?.postMessage({typ:'toryWorld',moj:r?.moj,format:r?.format,tor},'*')
  }
  window.addEventListener('message',async e=>{
    if(e.source!==okno.contentWindow||e.origin!=='null'||sygnal.aborted||sesja!==aktualna)return
    const w=e.data
    if(gra&&w?.typ==='powrotWorld'){wroc();return}
    if(gra&&w?.typ==='glosWorld'&&['0','20','60','120','-1'].includes(w.odstep)&&['Przy trasie','Obok','Wyłącz'].includes(w.portret)){
      glosWorld={sesja:aktualna,wybor:{odstep:w.odstep,portret:w.portret}}
    }
    if(gra&&w?.typ==='krokWorld'&&Number.isInteger(w.nr)&&w.nr>=-1&&w.nr<=cele.length){
      krok.hidden=w.nr<0
      wykonanie=w.nr<0?null:w.nr+' / '+cele.length+' odcinków planu ukończonych w symulacji'
      krok.textContent=krok.hidden?'':w.nr===cele.length?wykonanie:
        'Plan · '+(w.nr+1)+'/'+cele.length+' · '+cele[w.nr]+(cele[w.nr+1]?' → '+cele[w.nr+1]:'')
    }
    if(gra&&w?.typ==='stadionWorld'&&document.documentElement.hasAttribute('data-atlas')){
      const wazna=()=>!sygnal.aborted&&sesja===aktualna&&okno.isConnected
      const raport=wykonanie
      kolejkaStadionu=kolejkaStadionu.then(async()=>{
        if(!wazna())return
        try{
          const {probyStadionu,biegStadionu}=await api('atlas',{op:'stadion',z:w.z})
          if(!wazna())return
          const proba=probyStadionu?.[0]
          if(w.z.meta&&proba?.meta){
            zWorld={wykonanie:proba.c.typ===2?raport:null,odcinki:(zWorld?.odcinki??0)+1,
              metry:(zWorld?.metry??0)+proba.m,punkty:zWorld?.punkty??0,zrodlo:'symulator'}
          }
          okno.contentWindow?.postMessage({typ:'zapisStadionu',nr:w.nr,probyStadionu,biegStadionu},'*')
        }catch{
          if(wazna())okno.contentWindow?.postMessage({typ:'zapisStadionu',nr:w.nr,blad:true},'*')
        }
      })
    }
    if(gra&&['gotowyWorld','etap','duch','ulubione'].includes(w?.typ)&&document.documentElement.hasAttribute('data-atlas')){
      try{
        const stan=await api('atlas',w?.typ==='gotowyWorld'?{op:'stan'}:w?.typ==='ulubione'?{op:'ulubione',droga:w.droga,usun:w.usun}:w?.typ==='duch'?{op:'duch',klucz:w.klucz,slad:w.slad}:{op:'etap',z:w.z})
        if(!sygnal.aborted&&sesja===aktualna)okno.contentWindow?.postMessage({typ:'atlas',stan:{probyStadionu:stan.probyStadionu,biegStadionu:stan.biegStadionu,ulubione:stan.ulubione,odwiedzone:stan.odwiedzone,etap:stan.etap,duchy:stan.duchy}},'*')
      }catch{if(!sygnal.aborted)opis.textContent='Archiwum World niedostępne. Gra działa w tej sesji.'}
    }
    if(gra&&w?.typ==='arena'&&startAreny?.sesja===aktualna){
      const numer=++wydano
      try{obrazAreny(await api('arena',{op:'ruch',kod:startAreny.kod,m:w.m}),numer)}
      catch{obrazAreny(null,numer);if(!sygnal.aborted)opis.textContent='Arena nie potwierdziła pomiaru.'}
    }
    if(gra&&w?.typ==='gotowyWorld'&&startAreny?.sesja===aktualna){
      const numer=++wydano
      const r=await api('arena',{op:'widok',kod:startAreny.kod}).catch(()=>null)
      obrazAreny(r,numer)
      if(!sygnal.aborted&&r?.moj&&r.za!==null)okno.contentWindow?.postMessage({typ:'arena',za:r.za,format:r.format,metry:r.metry,sensor:r.sensor},'*')
    }
    if(gra&&w?.typ==='gotowyWorld'){
      // Kto w One wyłączył żarty albo woli krócej, ma tak samo w World. Idą tam dwie odpowiedzi „tak” albo „nie”, bez reszty preferencji.
      const sposob=document.documentElement.hasAttribute('data-czeslaw')?(await api('czeslawPamiec',{}).catch(()=>null))?.sposob:null
      if(sygnal.aborted||sesja!==aktualna)return
      if(sposob||glosWorld)okno.contentWindow?.postMessage({typ:'wieslawWorld',zarty:sposob?.zarty,krotko:sposob?.krotko,glos:glosWorld?.wybor},'*')
      const dzis=datowane?.[postep.dzien]?.map(w=>w.typ+(w.minuty?' '+w.minuty+' min':w.metry?' '+km(w.metry):'')).join(' + ')||a.plan[postep.dzien]
      if(typeof dzis==='string'&&dzis)okno.contentWindow?.postMessage({typ:'planWorld',odcinki:datowane?.[postep.dzien]?.flatMap(w=>w.odcinki??(w.metry?[{rodzaj:w.typ,metry:w.metry}]:[])).map(({rodzaj,metry,sekundy,powtorzenia,przerwa,truchtSek,postojSek})=>({rodzaj,metry,sekundy,powtorzenia,przerwa,truchtSek,postojSek})),plan:'Dziś w planie: '+dzis+'. Symulacja nie zamyka treningu.'},'*')
    }
    if(tydzien&&w?.typ==='gotowy'){
      okno.contentWindow?.postMessage({typ:'plan',plan:a.plan,tydzien:postep.tydzien,serie:postep.serie,biegi,jasny:motyw?.checked===true},'*')
    }
    if(tydzien&&w?.typ==='tydzien'&&w.dni===7)okno.dataset.gotowy='tak'
    if(gra&&w?.typ==='wynik'){
      // Ile odcinków planu przeszła symulacja, jest częścią tej samej chwili co wynik.
      const q={kanal,nr:++kolejnosc,punkty:w.punkty,metry:w.metry,zrodlo:w.zrodlo},raport=wykonanie
      poprzedni=poprzedni.then(()=>zapiszWynik(q,raport))
    }
  },{signal:sygnal})
  if(gra&&globalThis.BM_STUDIO?.obserwuj){
    okno.addEventListener('load',()=>{
      globalThis.BM_STUDIO.obserwuj(({typ,ms,gest,t,okresMs,stan})=>{
        const wiek=performance.timeOrigin+performance.now()-t
        if(!sygnal.aborted&&sesja===aktualna&&Number.isFinite(t)&&wiek>=0&&wiek<=250)
          okno.contentWindow?.postMessage({typ:'odczyt',sensor:typ,ms,gest,t,okresMs,stan},'*')
      },sygnal)
    },{once:true,signal:sygnal})
  }
  if(tydzien){
    motyw?.addEventListener('change',()=>okno.contentWindow?.postMessage({typ:'motyw',jasny:motyw.checked},'*'),{signal:sygnal})
    if(!lokalny)przycisk(root,'Zmień coś w planie',()=>sekcja('Plan i wykonanie'))
  }
  okno.src=strona
}
// Znaki Signature są dekoracyjne. Dostępna nazwa i akcja pozostają na przycisku.
const znaki={
  'Mój tydzień':'M3 19V9m6 10V4m6 15v-7m6 7V6',
  Planowanie:'M4 5h16v16H4ZM8 3v4m8-4v4M8 14l3 3 5-6',
  'Mój dzień':'M2 12h5l3-9 4 18 3-9h5',
  Historia:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l4 2',
  'Dziennik treningów':'M5 3h14v18H5ZM9 8h6m-6 4h6m-6 4h4',
  'Generator planu':'M12 3v4m0 10v4M3 12h4m10 0h4M6 6l3 3m6 6 3 3m0-12-3 3m-6 6-3 3',
  Jedzenie:'M4 3v6q3 6 6 0V3M7 3v18m12 0V3q-6 4-5 11h5',
  Odznaki:'M8 11 3 2h6l3 5 3-5h6l-5 9M6 16a6 6 0 1 0 12 0 6 6 0 1 0-12 0',
  'Miasto Dobra':'M2 21V9h6V3h8v9h6v9ZM8 9v12m8-9v9',
  Społeczność:'M2 21a7 7 0 0 1 14 0M5 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0M17 5a4 4 0 0 1 0 7m0 3q5 1 5 6',
  Profil:'M4 21a8 7 0 0 1 16 0M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  Cele:'M21 12a9 9 0 1 1-9-9m4 9a4 4 0 1 1-4-4m0 4L22 2',
  Wyzwania:'M3 21V3l17 5-17 6',
  'Plan i wykonanie':'M4 5h16v16H4ZM8 3v4m8-4v4M8 14l3 3 5-6',
  'Forma i analiza':'M3 17l6-6 4 4 8-9M15 6h6v6',
  Wiesław:'M3 5h18v11H12l-5 4v-4H3ZM8 9.5h8M8 12.5h5',
  'Moje studio':'M3 21V9l9-6 9 6v12h-6v-6H9v6Z',
  Siła:'M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12',
  Sprzęt:'M3 17h17a2 2 0 0 0 1-3l-6-2-4-5-3 2H4Zm0 0v2h18v-2M10 11l2-1.5',
  'Dziennik żywieniowy':'M4 3v6q3 6 6 0V3M7 3v18m12 0V3q-6 4-5 11h5',
  'Ból i dyskomfort':'M12 3v10m0 5v.5M3 21h18L12 3Z',
  'Pomoc i bezpieczeństwo':'M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6ZM12 8v8M8 12h8',
  'Profil sportowy':'M4 21a8 7 0 0 1 16 0M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  Porównywarka:'M4 20V10h5v10m6 0V4h5v16M2 20h20',
  Pojedynki:'M3 4l17 16M4 20 21 3M3 9V3h6m6 0h6v6',
  Starty:'M2 20 12 3l10 17ZM7 12l5 3 5-3',
  'Moje wizyty':'M4 4h16v16H4ZM8 12l3 3 5-6',
  Wiadomości:'M3 4h18v13H9l-6 4ZM7 9h10m-10 4h7',
  Powiadomienia:'M6 17V10a6 6 0 0 1 12 0v7l2 2H4ZM10 21h4',
  Kalendarz:'M3 5h18v16H3ZM3 10h18M8 3v4m8-4v4M8 15h2'
}
function znak(b){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  const path=document.createElementNS(svg.namespaceURI,'path')
  path.setAttribute('d',znaki[b.textContent]??'M7 4l10 8-10 8Z')
  svg.setAttribute('viewBox','0 0 24 24')
  svg.setAttribute('aria-hidden','true')
  svg.append(path)
  b.prepend(svg)
}
// Menu w stałych grupach. Nazwa spoza listy (na przykład nowa wizyta albo seria mobilności) trafia na początek, do spraw na dziś.
const GRUPY_MENU=[['Na dziś',['Mój dzień','Wiesław']],['Plan i trening',['Kalendarz','Plan i wykonanie','Dziennik treningów','Generator planu','Siła','Starty','Sprzęt','Historia']],['Wyniki',['Forma i analiza','Profil sportowy','Porównywarka','Cele','Wyzwania','Odznaki']],
  ['Zdrowie i jedzenie',['Jedzenie','Dziennik żywieniowy','Ból i dyskomfort','Pomoc i bezpieczeństwo']],['Ludzie',['Wiadomości','Powiadomienia','Społeczność','Pojedynki','Miasto Dobra','Profil']]]
function grupujMenu(menu){
  const wszystkie=[...menu.children],znane=GRUPY_MENU.flatMap(g=>g[1])
  menu.replaceChildren()
  for(const [i,[nazwa,typy]] of GRUPY_MENU.entries()){
    const l=typy.flatMap(t=>wszystkie.filter(b=>b.textContent===t))
    if(!i)l.push(...wszystkie.filter(b=>!znane.includes(b.textContent)))
    if(!l.length)continue
    el(menu,'small',nazwa,'sig-grupa')
    menu.append(...l)
  }
}
async function sciezki(a,datowane){
  const stan=await api('seria')
  const zadane=datowane?.[stan.dzien]?.map(w=>w.typ).join(' + ')
  const dzis=el(root,'p','Dziś · '+(zadane||a.plan[stan.dzien]||'Bez planu')+' · '+(beta?dzienWpisu(stan.data):stan.data),'sig-dzis')
  root.querySelector('.tydzien')?.children[stan.dzien]?.setAttribute('aria-current','date')
  const menu=el(root,'div','','wiersz')
  if(!lokalny){
    const tytul=root.querySelector('h1')
    menu.classList.add('sig-menu')
    menu.setAttribute('role','group')
    menu.setAttribute('aria-label','Nawigacja zawodnika')
    const rozwin=el(root,'button','Całe menu','sig-rozwin')
    menu.id='sciezki'
    rozwin.setAttribute('aria-controls',menu.id)
    rozwin.setAttribute('aria-expanded','false')
    rozwin.onclick=()=>{
      const pelne=menu.classList.toggle('sig-pelne')
      rozwin.setAttribute('aria-expanded',String(pelne))
      rozwin.textContent=pelne?'Zwiń menu':'Całe menu'
    }
    tytul.after(dzis,...root.querySelectorAll('.sig-centrum'),rozwin,menu)
  }
  if(!lokalny)for(const typ of ['Mój dzień','Historia','Jedzenie','Odznaki','Miasto Dobra','Społeczność']){
    przycisk(menu,typ,()=>sekcja(typ))
  }
  if(!lokalny&&document.documentElement.hasAttribute('data-heritage'))for(const t of ['Plan i wykonanie','Dziennik treningów','Forma i analiza','Dziennik żywieniowy','Ból i dyskomfort','Pomoc i bezpieczeństwo','Profil sportowy','Porównywarka','Profil','Cele','Wyzwania','Pojedynki','Starty',...(beta?['Siła','Sprzęt']:[])])przycisk(menu,t,()=>sekcja(t))
  if(!lokalny&&document.documentElement.hasAttribute('data-czeslaw'))przycisk(menu,'Wiesław',()=>sekcja('Wiesław'))
  if(!lokalny&&a.studio)przycisk(menu,'Moje wizyty',()=>sekcja('Moje wizyty'))
  if(!lokalny&&a.studio&&maStudioOs)przycisk(menu,'Moje studio',studioOs)
  if(!lokalny&&(a.zgoda||beta)){
    const info=await api('powiadomienia').catch(e=>{
      if(['401','403'].includes(e.message))throw e
      return null
    })
    if(!info)el(root,'p','Nie udało się odczytać powiadomień. Spróbuj ponownie po powrocie do tygodnia.')
    else if(info.dostepne||beta){
      przycisk(menu,'Wiadomości',()=>sekcja('Wiadomości'))
      if(beta)przycisk(menu,'Powiadomienia',()=>sekcja('Powiadomienia'))
      // Nowość prowadzi tam, gdzie można ją przeczytać. Z „Centrum dnia” stoi tuż pod dzisiejszym treningiem.
      const centrum=root.querySelector(':scope>.sig-centrum')
      let pas
      const nowosc=(ile,tekst,typ)=>{
        if(!ile)return
        if(!centrum?.firstElementChild)return el(root,'p',tekst+' · '+ile,'uwaga')
        if(!pas){
          pas=el(centrum,'div','','sig-nowe')
          pas.setAttribute('role','group')
          pas.setAttribute('aria-label','Nowości')
          const gdzie=centrum.querySelector('.s4-top')??centrum.firstElementChild
          gdzie.after(pas)
        }
        przycisk(pas,tekst+' · '+ile,()=>sekcja(typ))
      }
      nowosc(info.znajomi,'Nowe wiadomości od zawodników','Wiadomości')
      nowosc(info.spolecznosc,'Nowe zdarzenia','Społeczność')
      nowosc(info.odpowiedzi,'Nowe odpowiedzi trenera','Wiadomości')
      nowosc(info.podTreningami,'Nowe odpowiedzi trenera pod treningami','Dziennik treningów')
      nowosc(info.nowe>99?'99+':info.nowe,'Nieprzeczytane wiadomości','Wiadomości')
    }else el(root,'p','Skrzynka niedostępna. Brak aktywnego połączenia z trenerem.')
  }
  await powtorzenia(root)
  if(!lokalny)przycisk(menu,'Generator planu',generatorPlanu)
  // Kalendarz zawodnika to ten sam wspólny kalendarz, co u trenera. Osadzony tydzień z dawnej aplikacji zostaje w pokazach bez kont.
  if(!lokalny)przycisk(menu,'Kalendarz',()=>beta?sekcja('Kalendarz'):pokazModul('Kalendarz',a,stan))
  for(const [i,t] of a.plan.entries()){
    if(t!=='Mobilność'||datowane?.[i]?.some(w=>w.typ==='Dzień wolny'))continue
    const n=stan.serie[i]
    const dzien=['Pon','Wt','Śr','Czw','Pt','Sob','Ndz'][i]
    const akcja=n===16?'Podsumowanie':n?'Wznów':'Ćwicz'
    przycisk(menu,akcja+' · '+dzien+' · '+n+'/16',()=>pokazModul(t,a,stan,i),'glowny')
  }
  if(!lokalny){
    for(const b of menu.children)znak(b)
    grupujMenu(menu)
  }
  if(!lokalny&&!domowe)(await import('./laboratorium.mjs')).laboratorium(root,{el,przycisk},['Wiesław Next','World'],t=>pokazModul(t,a,stan,undefined,datowane))
  if(lokalny){
    el(root,'p','Potwierdzenia zostają na tym urządzeniu. Zmiana tygodnia rozpoczyna nową serię.','sub')
    return
  }
  if(!beta||a.plan.includes('Mobilność'))el(root,'p',beta?'Postęp mobilności zapisuje się na Twoim koncie.':stan.trwale?'Postęp mobilności zapisuje się na tym komputerze.':'Postęp trwa do restartu serwera.','sub')
  await historiaWorld(root)
}
async function powtorzenia(root){
  // O powtórzeniach rozstrzyga zawodnik w Moim koncie, a pytanie po dogrywce przychodzi, gdy nikt tam już nie zagląda.
  const konto=document.querySelector('header a[href="/genesis#konto"]')?.getAttribute('href')
  const pytan=konto?(await api('dawne',{typ:'stan'}).catch(e=>{
    if(['401','403'].includes(e.message))throw e
    return {}
  })).pytan:0
  if(pytan){
    const p=el(root,'p',(pytan===1?'Jeden z Twoich treningów mógł':'Kilka Twoich treningów mogło')+' zapisać się dwa razy. Wiesz to tylko Ty. ','uwaga')
    el(p,'a','Sprawdź w Moim koncie').href=konto
  }
}
async function historiaWorld(root){
  const w=await api('historiaGry')
  if(w.length){
    const historia=el(root,'details')
    const opis=r=>(r.zrodlo==='gra'?'gra':'symulator')+' · '+r.metry+' m · '+r.punkty+' pkt'
    el(historia,'summary','World · '+opis(w.at(-1)))
    el(historia,'p','Ostatnie rozgrywki · do 30 wyników. Bez wpływu na sport i zbiórki.')
    const lista=el(historia,'ol')
    for(const r of w.reverse())el(lista,'li',opis(r))
  }
}
const root=document.querySelector('main')
const pasek=document.querySelector('nav')
const skroty=document.querySelector('.sig-nawigacja')
const stan=document.querySelector('[role=status]')
const role={zawodnik:'Zawodnik',trener:'Trener',wlasciciel:'Właściciel',pracownik:'Recepcja',administrator:'Administrator',klub:'Członek klubu',operator:'Operator'}
const nazwy=document.documentElement.hasAttribute('data-ulice')?{
 ...(document.documentElement.hasAttribute('data-identity')?Object.fromEntries(['Pierwszy bieg','Pierwsza piątka','Do półmaratonu','Maratończyk','Ultra','Triathlon','Rower','Siła','Powrót','Trener i zawodnik','Północ · para','Południe · para','20 sezonów'].map((n,i)=>['id'+i,n])):{}),
 ...(document.documentElement.dataset.soul?{trener:'Trener'}:{}),ewa:'Administrator ulic',b2:'Zawodnik 02',ola:'Zawodnik bez zgody',jan:'Administrator drugiego klubu',s1:'Zawodnik 03',solo:'Zawodnik 04'
}:document.documentElement.hasAttribute('data-warsztat')?{
 s1:'Pierwszy trening',b2:'Maratończyk',b5:'Bieg na 5 km',wraca:'Powrót po przerwie',kola:'Kolarz',sila:'Trening siłowy',tr:'Trener grupy',ewa:'Właścicielka studia'
}:{demo:'Studio • trzy role',b2:'Zawodnik 02',recepcja:'Pracownik recepcji',solo:'Trener niezależny',s1:'Zawodnik klubu',fit:'Właściciel siłowni',admin:'Administrator siłowni',f1:'Klient siłowni',operator:'Operator platformy'}
let sesja,wybrany,blokada=false,rewizja=0,generacja=0
function el(p,t,v='',c=''){
  const n=document.createElement(t)
  n.textContent=v
  if(c)n.className=c
  if(t==='h1'&&Object.hasOwn(znaki,v))znak(n)
  p.append(n)
  return n
}
function przycisk(p,v,akcja,c=''){
  const b=el(p,'button',v,c)
  b.onclick=()=>wykonaj(akcja)
  return b
}
// Pole wyboru zapisuje się od razu, tą samą drogą co przycisk.
przycisk.wykonaj=wykonaj
function lista(p,nazwa,opcje,v){
  const opis=el(p,'label',nazwa)
  const s=el(opis,'select')
  for(const [id,t] of opcje)el(s,'option',t).value=id
  if(v!==undefined)s.value=v
  return s
}
// Odczyty całego zespołu i odpowiedzi Wiesława. Pierwszy po starcie serwera liczy wszystko od nowa, więc na wolnym komputerze trwa kilka sekund.
// Kopia planu na tym urządzeniu ma wiedzieć o wstrzymaniu treningu od razu, a nie przy następnym otwarciu tygodnia.
addEventListener('one:wstrzymanie',()=>beta&&void Promise.all([api('kontekst'),import('/bez-internetu.mjs')]).then(([k,m])=>k.rola==='zawodnik'&&m.odswiezPlan(k,api,{wymus:true})).catch(()=>{}))
const DLUGIE=new Set(['porannyBrief','panelTrenera','kalendarzZespolu','zestawienieZespolu','czeslawStart','czeslaw','czeslawPodpowiedzi'])
const mobilneAPI=globalThis.document?.querySelector?.('meta[name="one-alpha"]')?.dataset.api
let trwaAPI=0
// Polecenia, które niczego nie zmieniają. Po zgubionej odpowiedzi na nie ekran po prostu zostaje. Każde inne mogło coś zapisać i wtedy mówimy to wprost.
const ODCZYTY=new Set(`kontekst teczka trendy tydzienPlanu treningi porownaj dzien seria historiaSerii sygnaly treningWizyty mojeWizyty medale czeslawPamiec czeslawPropozycje czeslawPodpowiedzi
  czeslawPodpowiedz czeslawStart czeslawHistoria warsztat skrzynka rozmowy rozmowa mojKalendarz rejestrFit panelTrenera historiaGry analiza zywienie zdarzenia tydzienPosilkow raportSerii pulpit posilek odcinek kalendarzOkresu
  historiaBiegow bol ustawieniaPowiadomien statystykiStartow raportTreningow posilkiDnia porownanie porownajOsoby porannyBrief podgladZmian noweBole mojeStarty mojePlany glos blokiPlanu zgloszoneWiadomosci
  zestawienieZespolu zdjecieZgloszone zdjecieRozmowy wydarzenia wdrozenia sezon rekordyOsoby regeneracja raportOkresu raportBiegu profilSportowy porownajStarty podgladWdrozenia podgladPlanu podgladKorekty
  podgladFit planPosilkow notatkiTrenera listaZakupow kalendarzZespolu kalendarzZawodow generator etykietaPorcji pomiary wpisyGrupy wyzwania wykonaniaJednostki kluczSzkicu decyzjePlanu plan`.split(/\s+/))
const ODCZYTY_HERITAGE=new Set(['akcje','cele','kolejka','mojeDecyzje','pokazFoto','skrzynka','sport','stan','starty','strona','uprawnienia'])
const samOdczyt=(typ,q)=>typ==='heritage'?ODCZYTY_HERITAGE.has(q?.typ):typ==='udzialUlica'?['plan','stan','moje','gablota'].includes(q?.op):ODCZYTY.has(typ)
let zapisWCzynnosci=false,zapisanoWCzynnosci=false
// Kogo dotyczy otwarty ekran. Szkic po utracie sesji wraca tylko do tej samej osoby.
let celEkranu=null
// Zapis, którego odpowiedź zginęła. Ponowiony bez zmian idzie z tym samym numerem, także po nowym logowaniu.
const NUMER_ZAPISU={wiadomosc:'klucz',zapiszBol:'id'},podpisZapisu=(typ,q)=>JSON.stringify([typ,{...q,[NUMER_ZAPISU[typ]]:null,wersja:null}])
let niepewnyZapis=null
if(mobilneAPI||globalThis.document?.querySelector?.('meta[name="one-serwer"]'))addEventListener('one-przed-aktualizacja',e=>{
  const powod=schowek?'schowek':zmieniono()?'edycja':wRuchu()||czyWorld(root.dataset.ekran)||root.dataset.ekran==='Arena'?'trening':blokada?'operacja':trwaAPI?'synchronizacja':''
  if(powod){e.preventDefault();e.powod=powod}
})
// Do porównania, czy to nadal ta sama sesja. Nic nie wychodzi poza kartę.
api.kto=()=>sesja??null
async function api(typ,q){
  const zmienia=!samOdczyt(typ,q)
  if(zmienia)zapisWCzynnosci=true
  if(typeof q?.cel==='string')celEkranu=q.cel
  if(NUMER_ZAPISU[typ]&&niepewnyZapis?.podpis===podpisZapisu(typ,q))q={...q,[NUMER_ZAPISU[typ]]:niepewnyZapis.numer}
  try{
    const w=await zapytaj(typ,q)
    if(zmienia){zapisanoWCzynnosci=true;niepewnyZapis=null}
    return w
  }catch(e){
    if(NUMER_ZAPISU[typ]&&chwilowyBlad(e))niepewnyZapis={podpis:podpisZapisu(typ,q),numer:q[NUMER_ZAPISU[typ]]}
    throw e
  }
}
async function zapytaj(typ,q){
  if(!mobilneAPI)return wywolajOne(typ,q)
  // Odczyt kontekstu co 2 s nie jest pracą użytkownika. Pozostałe operacje nadal blokują zmianę.
  const praca=typ!=='kontekst'
  if(praca)trwaAPI++
  const zapis=/^(zapisz|dodaj|usun|zmien|wyslij|potwierdz|edytuj|ustaw(?!ienia)|przenies)/.test(typ)
  const wynik=detail=>dispatchEvent(new CustomEvent('one-alpha-wynik',{detail}))
  if(zapis)wynik('trwa')
  try{
    const r=await wywolajOne(typ,q)
    if(typ==='zapiszReczny'&&(!/^[a-f0-9]{48}$/.test(r?.id)||typeof r.powtorzenie!=='boolean'))throw Error('502')
    if(zapis&&typ!=='zapiszReczny')wynik('potwierdzono')
    return r
  }catch(e){
    // Wygasła sesja przy samym odczycie niczego nie gubi, więc nie jest ryzykiem i nie pyta o zgodę na aktualizację.
    if(zapis||['409','426'].includes(e.message))wynik(e.message)
    else if(e.message==='401')wynik('sesja')
    throw e
  }finally{if(praca)trwaAPI--}
}
// Nowa sesja tej samej osoby w tej samej roli, bez zamykania ekranu. Odmowa 401 przyszła przed wykonaniem polecenia, więc powtórzenie niczego nie zdubluje.
// Inna osoba, inna rola albo odebrany dostęp: null, i widok zamyka się tak jak dotąd.
let kimJestem=null,cicho=null
const odnowCicho=stara=>{
  if(stara!==sesja)return Promise.resolve(!!sesja)
  return cicho??=(async()=>{
    const nr=generacja,nowa=await globalThis.oneOdnow?.()
    if(!nowa||!kimJestem||nr!==generacja)return false
    const r=await fetch('/v1',{signal:AbortSignal.timeout(8000),method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({typ:'kontekst',sesja:nowa})}).catch(()=>null),k=r?.ok?await r.json():null
    if(!k||nr!==generacja||[k.konto,k.org,k.rola].join()!==kimJestem)return false
    sesja=nowa;rewizja=k.rewizja
    return true
  })().finally(()=>{cicho=null})
}
async function wywolajOne(typ,q,drugi=false){
  if(lokalny){
    const {lokalnie}=await import('./lokalnie.mjs')
    return lokalnie(typ,q)
  }
  const start={sesja,rewizja,generacja}
  const foto=typ==='wyslijZdjecie'||typ==='heritage'&&q?.typ==='dodajFoto'||typ==='studioOs'&&['logo','zapiszScenariusz','dodajZdjecie','opublikujDokument','importProbny','zapiszMape','dopiszWejscia','zapiszPlanSily','kreatorKlubu'].includes(q?.typ)
  const r=await fetch(foto?'/v1/foto':'/v1',{signal:AbortSignal.timeout(foto?12000:DLUGIE.has(typ)?25000:4500),method:'POST',headers:{'Content-Type':'application/json',...(mobilneAPI?{'X-One-API':mobilneAPI}:{})},body:JSON.stringify({typ,q,sesja,rewizja})})
  if(r.status===401&&!drugi&&start.sesja&&typ!=='wyjdz'&&await odnowCicho(start.sesja))return wywolajOne(typ,q,true)
  // Odmowa może przyjść z automatycznego zapisu przed kontrolą okresową.
  // Nie zamykaj nowego konta po spóźnionej odpowiedzi z poprzedniej sesji.
  if(r.status===401&&start.sesja===sesja&&start.generacja===generacja&&!blokada&&czyWorld(root.dataset.ekran)){
    wyczysc()
    sesja=null
    glosWorld=null
    delete api.gablota
    stan.textContent='Sesja wygasła. Zaloguj się na to samo konto i otwórz World. Na stadionie wybierz „Wznów zapis”, jeśli jest dostępny. Niepotwierdzony fragment może wymagać powtórzenia.'
    przycisk(root,beta?'Zaloguj się':'Wybierz konto',wejscie)
    dispatchEvent(new Event('one-wygasla'))
  }
  // Brama telefonów (zywe/brama.mjs): to urządzenie odłączono. Szyfrowana kopia formularza zostaje i wróci po ponownym połączeniu.
  if(r.status===403&&mobilneAPI&&(await r.clone().json().catch(()=>null))?.odlaczony)location.replace('/para')
  // Odmowa bywa pytaniem: przy podobnym treningu serwer mówi, o który wpis chodzi.
  // Przy błędzie serwera przychodzi numer zgłoszenia (diagnostyka.mjs).
  if(!r.ok)throw Object.assign(Error(String(r.status)),[400,409,500].includes(r.status)||typ==='studioOs'?await r.json().catch(()=>({})):{})
  const dane=await r.json()
  if(typ==='kontekst'&&start.sesja===sesja)kimJestem=[dane.konto,dane.org,dane.rola].join()
  // Podczas pobierania danych inna karta mogła wycofać zgodę.
  if(['kluczSzkicu','teczka','trendy','rekordyOsoby','wykonaniaJednostki','kalendarzZespolu','zestawienieZespolu','podgladZmian','kalendarzOkresu','mojKalendarz','atlas','arena','udzialUlica','rozmowy','rozmowa','zdjecieRozmowy','zgloszoneWiadomosci','ustawieniaPowiadomien','telefon','mojePlany','podgladPlanu','mojeStarty','kalendarzZawodow','planPosilkow','listaZakupow','statystykiStartow','porownajStarty','zywienie','analiza','raportOkresu','regeneracja','warsztat','podgladWdrozenia','wdrozenia','panelTrenera','porannyBrief','bol','noweBole','profilSportowy','porownanie','porownajOsoby','notatkiTrenera','blokiPlanu','treningi','tydzienPlanu','raportTreningow','podgladFit','rozstrzygnijFit','porownaj','medale','seria','wpisyGrupy','probaAkcji','wyzwania','dzien','heritage','rejestrFit','sygnaly','otworzUwage','pomiary','historiaBiegow','glos','treningWizyty','odcinek','mojeWizyty','generator','etykietaPorcji','posilkiDnia','skrzynka','powiadomienia','historiaSerii','sezon','raportBiegu','decyzjePlanu','pulpit','raportSerii','plan'].includes(typ)){
    const aktualny=()=>start.sesja===sesja&&start.generacja===generacja&&start.rewizja===rewizja
    if(!aktualny())throw Error('409')
    const k=await api('kontekst')
    if(!aktualny()||k.rewizja!==start.rewizja)throw Error('409')
  }
  // Wiesław podaje daty jak w danych. Człowiek czyta „28 grudnia”.
  return typ.startsWith('czeslaw')?zdania(dane):dane
}
const lokalny=globalThis.document?.documentElement?.hasAttribute('data-lokalnie')??false
// Prawdziwe konta: bez próbnych biegów i bez słów o danych testowych.
const beta=globalThis.document?.documentElement?.hasAttribute('data-beta')??false
// Dwie osoby na jednym komputerze (prywatne/). Nie ma tu połączenia z zegarkiem, Bety ani niczego, co wymaga innych ludzi.
const domowe=globalThis.document?.documentElement?.hasAttribute('data-dom')??false
const bledyBety={'503':'Usługa chwilowo nie odpowiada. Spróbuj za chwilę.','401':'Sesja wygasła. Zaloguj się ponownie.'}
// Jedna karta. Bez serializacji pól, ponownego wysyłania i zapisu na dysku.
let schowek=null,edycja=null
// Zmianą jest wartość inna niż ta, od której zaczęła się edycja. Puste pole rozmowy po wysłaniu i cofnięta zmiana niczego nie wstrzymują.
const poczatkowe=new WeakMap(),wartosc=f=>['checkbox','radio'].includes(f.type)?String(f.checked):f.value
// Warstwa mapy, szybkość odtwarzania i wybór wykresów niczego nie zapisują, więc nie są szkicem. Karta treningu pod podglądem pliku już tak.
const samWidok=f=>f.matches('select,[type=range],[type=checkbox],[type=radio]')&&f.closest('[data-tylko-widok],[data-blok=zapis-treningu]')?.hasAttribute('data-tylko-widok')
root.addEventListener('focusin',e=>{if(e.target.matches('textarea,select,input')&&!samWidok(e.target)&&!poczatkowe.has(e.target))poczatkowe.set(e.target,wartosc(e.target))})
const zmieniono=()=>edycja&&root.contains(edycja)&&(wartosc(edycja)!==(poczatkowe.get(edycja)??null)||[...root.querySelectorAll('textarea,select,input')].some(f=>f!==edycja&&poczatkowe.has(f)&&wartosc(f)!==poczatkowe.get(f)))
root.addEventListener('input',e=>{
  if(!lokalny&&sesja&&e.target.matches('textarea,select,input:not([type=password],[type=file],[type=search])')&&!samWidok(e.target)){
    edycja=e.target
    pilnujPol()
    if(root.pf&&edycja.closest('dialog.pf-add,.odczucia')&&navigator.onLine&&stan.textContent!=='Niezapisane zmiany')stan.textContent='Niezapisane zmiany'
  }
})
let poPrzerwie=false
globalThis.addEventListener?.('beforeunload',e=>{
  if(!poPrzerwie&&(schowek||zmieniono())){e.preventDefault();e.returnValue=true}
})
const wspolneUrzadzenie=()=>{try{return localStorage.getItem('one-wspolne-urzadzenie')==='1'}catch{return true}}
function ukryjSzkic(niepewny=false){
  if(!zmieniono()||schowek||!sesja||root.querySelector('input[type=password],input[type=file]:valid:not(:optional)'))return false
  schowekNiepewny=niepewny
  const nr=generacja,id=sesja,v=rewizja
  // Pola wracają na ekran dopiero po sprawdzeniu tej samej sesji i tych samych uprawnień, więc limit czasu nie chroni przed następną osobą:
  // kto ma czynną sesję, widzi całe konto. Zawodnik i trener mają czas do 12 godzin. Recepcja, właściciel i urządzenie oznaczone jako wspólne mają 5 minut.
  let wlasne=['zawodnik','trener'].includes(root.dataset.rola??root.querySelector('[data-rola]')?.dataset.rola)&&!wspolneUrzadzenie()
  let koniec=Date.now()+(wlasne?43200000:300000)
  const formularz=root.querySelector('dialog[open]')
  const kopia=edycja?.closest('.reczny')
  formularz?.removeAttribute('open')
  const zawartosc=[...root.childNodes],menu=[...pasek.childNodes],skryte=skroty?.hidden
  root.replaceChildren()
  pasek.replaceChildren()
  if(skroty)skroty.hidden=true
  stan.textContent=''
  const karta=el(root,'section','','pf-odzysk')
  el(karta,'h1',niepewny?'Zapis niepotwierdzony':'Formularz nie jest zapisany')
  el(karta,'p',niepewny?'Nie wiem, czy zmiana dotarła. Po odzyskaniu sprawdź zapis, zanim spróbujesz ponownie.':'Nie wyślę pól automatycznie. Sprawdź stan ochrony poniżej.')
  if(kopia?.dataset.kopia!=='tak')el(karta,'strong','Nie zamykaj ani nie odświeżaj tej karty.')
  const ochrona=el(karta,'p')
  const czas=el(karta,'p')
  const pozostalo=()=>{
    const s=Math.max(0,Math.ceil((koniec-Date.now())/1000))
    ochrona.textContent=kopia?.dataset.kopia==='tak'?'Bieg jest też zachowany na tym urządzeniu. Nawet po zamknięciu aplikacji dokończysz go z ekranu Dzisiaj.':wlasne?'Pola są tylko w tej otwartej karcie. Jeśli ją zamkniesz, trzeba będzie wpisać je jeszcze raz.':'Sprawdź połączenie przed upływem czasu.'
    czas.textContent=wlasne?'Formularz czeka w tej karcie do '+new Date(koniec).toLocaleTimeString('pl-PL',{hour:'2-digit',minute:'2-digit'})+'. Wylogowanie albo zmiana dostępu usunie go z karty.':'Do usunięcia szkicu: '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+'. Dotyczy schowka karty. Wylogowanie lub zmiana dostępu usunie pola z karty.'
  }
  pozostalo()
  const siec=el(karta,'p')
  siec.setAttribute('role','status')
  const lacze=new AbortController()
  const aktualizuj=()=>{siec.textContent=navigator.onLine?'Wybierz „Odzyskaj formularz”, aby sprawdzić dostęp.':'Brak połączenia. Czekam na sieć, aby sprawdzić dostęp.'}
  for(const typ of ['online','offline'])addEventListener(typ,aktualizuj,{signal:lacze.signal})
  aktualizuj()
  const odrzuc=()=>{
    if(schowek!==rekord)return
    wyczysc()
    el(root,'h2',kopia?.dataset.kopia==='tak'?'Twój bieg jest zachowany':'Szkic został usunięty')
    if(kopia?.dataset.kopia==='tak')el(root,'p','Zaloguj się i wybierz „Dokończ bieg” na ekranie Dzisiaj.')
    el(root,'p','Sprawdź, czy wpis jest w dzienniku. Jeśli go tam nie ma, wprowadź dane ponownie.')
    przycisk(root,'Sprawdź dostęp',pokaz)
    przycisk(root,beta?'Zaloguj się':'Wybierz konto',wejscie)
  }
  let timer=setTimeout(odrzuc,koniec-Date.now())
  const zegar=setInterval(pozostalo,1000)
  // Druga karta oznaczyła urządzenie jako wspólne: krótszy limit obowiązuje od tej chwili także tutaj.
  addEventListener('storage',e=>{
    if(e.key!=='one-wspolne-urzadzenie'||e.newValue!=='1'||!wlasne)return
    wlasne=false
    koniec=Math.min(koniec,Date.now()+300000)
    clearTimeout(timer)
    timer=setTimeout(odrzuc,koniec-Date.now())
    pozostalo()
  },{signal:lacze.signal})
  const rekord=schowek={zakoncz(){clearTimeout(timer);clearInterval(zegar);lacze.abort()}}
  przycisk(root,'Odzyskaj formularz',async()=>{
    let k
    try{k=await api('kontekst')}catch(e){
      if(brakSieci(e)||przerwa(e.message))return 'Nadal brak połączenia. Spróbuj sprawdzić dostęp za chwilę.'
      throw e
    }
    if(schowek!==rekord)return
    if(document.hidden)return 'Wróć do karty i potwierdź dostęp.'
    if(Date.now()>=koniec||nr!==generacja||id!==sesja||rewizja!==v||k.rewizja!==v||otwarty?.signal.aborted){
      odrzuc()
      return 'Minął czas albo zmienił się dostęp. Formularz usunięto.'
    }
    rekord.zakoncz()
    schowek=null
    schowekNiepewny=false
    bezOdpowiedzi=0
    pasek.replaceChildren(...menu)
    if(skroty)skroty.hidden=skryte
    root.replaceChildren(...zawartosc)
    formularz?.showModal()
    return niepewny?'Formularz odzyskany. Sprawdź zapis przed ponowieniem.':'Formularz odzyskany. Zapisz zmiany przed zamknięciem karty.'
  },'glowny')
  przycisk(root,'Usuń szkic z karty',async()=>{if(await pytanie('Usunąć niezapisane pola?')){odrzuc();return 'Usunięto szkic z karty.'}})
  return true
}
function wyczysc(){
  schowek?.zakoncz()
  clearTimeout(zegarSzkicu)
  schowek=edycja=ukryty=null
  pasek.inert=false
  if(skroty)skroty.inert=false
  powroty.clear()
  delete root.zapamietajWidok
  nasluch?.abort()
  nasluch=null
  slucha=false
  clearInterval(powrotSieci)
  zamknijModul()
  generacja++
  delete api.soul
  document.documentElement.classList.remove('so-cicho','so-lekko')
  delete root.dataset.rola
  delete root.dataset.studio
  delete root.dataset.ekran
  root.replaceChildren()
  pasek.replaceChildren()
  if(skroty)skroty.hidden=true
  document.documentElement.style.removeProperty('--marka')
}
// Niezapisane pola po utracie sesji (szkic-pol.mjs). Bieg wpisywany ręcznie ma własną, szyfrowaną kopię, więc go tu nie dublujemy.
let schowekNiepewny=false,zegarSzkicu=null
const kartaSzkicu=lokalny?null:document.createElement('section')
if(kartaSzkicu){kartaSzkicu.hidden=true;kartaSzkicu.className='szkic-pol';kartaSzkicu.setAttribute('aria-label','Niezapisany szkic');root.before(kartaSzkicu)}
const miejsceSzkicu=()=>({ekran:root.dataset.ekran??'',osoba:root.dataset.rola==='trener'?celEkranu??wybrany??null:null})
const rekordPol=()=>{
  if(!zmieniono()||edycja.closest('.reczny')?.dataset.kopia==='tak')return null
  const form=zbierz(root,edycja)
  return form&&{...miejsceSzkicu(),form}
}
const szkic=lokalny?null:szkicPol({api:typ=>wywolajOne(typ),magazyn:sessionStorage,wspolne:wspolneUrzadzenie,pasek(r){
  kartaSzkicu.replaceChildren()
  kartaSzkicu.hidden=!r
  if(!r)return
  el(kartaSzkicu,'strong','Masz niezapisany szkic')
  el(kartaSzkicu,'p',(r.niepewny?'Nie wiem, czy poprzedni zapis dotarł, więc najpierw sprawdź listę. ':'Nic nie wysłało się samo. ')+'Otwórz ten sam formularz'+(r.ekran?' na ekranie „'+r.ekran+'”':'')+(r.osoba?', u tej samej osoby,':'')+' i wybierz „Odzyskaj szkic”.')
  const komunikat=document.createElement('p')
  komunikat.setAttribute('role','status')
  const b=el(kartaSzkicu,'button','Odzyskaj szkic','glowny')
  b.type='button'
  b.onclick=()=>{
    if(blokada||!sesja)return
    const w=szkic.odzyskaj(root,miejsceSzkicu())
    if(typeof w==='string'){
      komunikat.textContent={'inne miejsce':'To inny ekran albo inna osoba. Szkic czeka'+(r.ekran?' na ekran „'+r.ekran+'”':'')+'.','brak formularza':'Tego formularza nie ma teraz na ekranie. Otwórz go i wybierz jeszcze raz.'}[w]??''
      return
    }
    niepewnyZapis=w.zapis
    stan.textContent='Szkic wstawiony. Sprawdź pola, ustaw od nowa zaznaczenia i zapisz.'+(w.brak.length?' Nie udało się wstawić: '+w.brak.join(', ')+'.':'')
    edycja?.focus()
  }
  const u=el(kartaSzkicu,'button','Usuń szkic')
  u.type='button'
  u.onclick=async()=>{if(await pytanie('Usunąć niezapisany szkic?'))szkic.zapomnij()}
  kartaSzkicu.append(komunikat)
}})
if(szkic)addEventListener('one-wyjscie',()=>szkic.zapomnij())
// Kwadrans bez ruchu na wspólnym komputerze (prywatne/ekran.mjs). Pola zostają zaszyfrowane dla właściciela, a ekran wraca do wyboru osoby.
if(szkic)addEventListener('one-kwadrans',async()=>{
  poPrzerwie=true
  clearTimeout(zegarSzkicu)
  if(!schowek&&sesja)await szkic.pamietaj(rekordPol())
  pozegnanie()
  root.replaceChildren()
  pasek.replaceChildren()
  location.replace('/genesis#przerwa')
})
const pilnujPol=()=>{if(!szkic||schowek)return;clearTimeout(zegarSzkicu);zegarSzkicu=setTimeout(zachowajPola,400)}
// Teraz, bez czekania. Widok schowany na chwilę to nie jest puste pole: spóźniony zegar kasował wtedy kopię osobie, która właśnie pisała.
const zachowajPola=()=>{clearTimeout(zegarSzkicu);if(szkic&&!schowek&&!ukryty&&sesja)void szkic.pamietaj(rekordPol())}
// Szkic razem z tym, czy poprzedni zapis mógł dotrzeć i pod jakim numerem go ponowić.
const naUtrate=()=>szkic?.utrata(schowek?null:rekordPol(),zapisanoWCzynnosci||schowekNiepewny||!!niepewnyZapis,niepewnyZapis)
// Sesja wygasła albo cofnięto zgodę. Najpierw zachowujemy to, co człowiek wpisał, potem zamykamy widok tak samo jak dotąd.
function pozegnanie(){
  clearTimeout(zegarSzkicu)
  const reczny=edycja?.isConnected&&zmieniono()&&edycja.closest('.reczny')?.dataset.kopia==='tak',niepewny=zapisanoWCzynnosci||schowekNiepewny||!!niepewnyZapis
  const jest=naUtrate()
  schowekNiepewny=false
  if(reczny)return 'Sesja wygasła. '+(niepewny?'Nie wiem, czy bieg się zapisał. Sprawdź dziennik.':'Nie zapisano tego biegu.')+' Po zalogowaniu na to samo konto otwórz „Dodaj bieg ręcznie” i wybierz „Przywróć ten bieg”.'
  if(jest)return niepewny?'Sesja wygasła, a nie wiem, czy poprzedni zapis dotarł. Zaloguj się na to samo konto i najpierw sprawdź listę. Wpisane pola są zachowane.':'Sesja wygasła. Nie zapisano zmian. Zaloguj się na to samo konto, a odzyskasz wpisane pola.'
  return zapisanoWCzynnosci?'Sesja wygasła. Zaloguj się ponownie i sprawdź, czy zmiany zostały zapisane.':zapisWCzynnosci?'Sesja wygasła. Nie zapisano zmian. Zaloguj się ponownie.':'Sesja wygasła. Zaloguj się ponownie.'
}
// Zapis wszystkiego, co czynność zmienia na ekranie, żeby po przejściowym błędzie dało się wrócić do ostatniego dobrego widoku: te same węzły, więc
// także te same pola, zaznaczenie i miejsce (Reality Check V, 29.12.2026: jeden przekroczony czas zabierał nawigację i cały panel).
function dziennikEkranu(){
  const zapis=[],o=new MutationObserver(l=>{zapis.push(...l)}),y=scrollY,fokus=document.activeElement,poprzednie=tutaj
  for(const n of [root,pasek])o.observe(n,{childList:true,subtree:true,attributes:true,attributeOldValue:true})
  const koniec=()=>{zapis.push(...o.takeRecords());o.disconnect()}
  return {koniec,cofnij(){
    koniec()
    let ruszone=false
    for(const z of zapis.splice(0).reverse()){
      if(z.type==='attributes'){
        if([root,pasek].includes(z.target)&&['inert','aria-busy'].includes(z.attributeName))continue
        if(z.oldValue===null)z.target.removeAttribute(z.attributeName)
        else if(z.target.getAttribute(z.attributeName)!==z.oldValue)z.target.setAttribute(z.attributeName,z.oldValue)
        continue
      }
      ruszone=true
      for(const n of z.addedNodes)if(n.parentNode===z.target)n.remove()
      for(const n of z.removedNodes)z.target.insertBefore(n,z.nextSibling?.parentNode===z.target?z.nextSibling:null)
    }
    tutaj=poprzednie
    if(!ruszone)return
    scrollTo(0,y)
    if(fokus?.isConnected&&document.activeElement===document.body)fokus.focus({preventScroll:true})
  }}
}
// Cudze dane i urządzenie wspólne: bez potwierdzonego dostępu treść znika z ekranu, ale nie z karty. Nawigacja stoi, a gdy serwer potwierdzi tę samą
// sesję i te same uprawnienia, wraca ten sam widok w tym samym miejscu. Najwyżej pięć minut od ostatniego potwierdzenia, potem jak dotąd od nowa.
let ukryty=null
function schowajWidok(){
  if(ukryty)return true
  if(!beta||!sesja||schowek||!pasek.childNodes.length||!root.childNodes.length||!wCierpliwosci())return false
  zachowajPola()
  const okna=[...root.querySelectorAll('dialog[open]')]
  for(const d of okna)d.removeAttribute('open')
  ukryty={zawartosc:[...root.childNodes],okna,y:scrollY,v:rewizja,nr:generacja}
  root.replaceChildren()
  pasek.inert=true
  if(skroty)skroty.inert=true
  stan.textContent='Nie można potwierdzić dostępu. Widok został zamknięty.'
  const karta=pusty(root,{znak:'uwaga',tytul:'Czekam na serwer',tekst:'Twój ekran wróci sam w to samo miejsce, gdy serwer potwierdzi dostęp.'})
  przycisk(karta,'Sprawdź dostęp',async()=>{
    const ten=await tenSamDostep(true)
    if(ten===null)return 'Serwer nadal nie odpowiada. Sprawdzam dalej.'
    if(ten&&odslon())return ''
    await pokaz()
  })
  return true
}
function odslon(){
  const u=ukryty
  if(!u||u.v!==rewizja||u.nr!==generacja||!wCierpliwosci())return false
  ukryty=null
  root.replaceChildren(...u.zawartosc)
  pasek.inert=false
  if(skroty)skroty.inert=false
  for(const d of u.okna)if(d.isConnected)d.showModal()
  scrollTo(0,u.y)
  stan.textContent=''
  return true
}
async function wykonaj(akcja){
  if(blokada)return
  const fokus=document.activeElement
  blokada=true
  // Gdy już wiemy, że nie ma łączności, dotknięcie menu najpierw pyta serwer. Inaczej bieżący ekran zniknąłby, zanim wiadomo, czy nowy da się pobrać.
  if(bezOdpowiedzi>1&&wlasnyWidok()&&!fokus?.closest('form,.reczny')){
    stan.textContent='Sprawdzam połączenie…'
    if(await tenSamDostep(true)===null){
      blokada=false
      stan.textContent=OSTATNI
      return
    }
  }
  root.setAttribute('aria-busy','true')
  const opisAkcji=fokus?.matches('button')&&/^(Zapisz|Zatwierdź|Przesuń trening)/.test(fokus.textContent.trim())?'Zapisywanie…':'Aktualizuję…'
  const kontrolka=fokus?.matches('button,select,input')?fokus:null
  const odczyt=opisAkcji==='Aktualizuję…'
  if(odczyt){
    stan.dataset.odczyt=''
    if(kontrolka)kontrolka.dataset.oczekiwanie=''
  }
  stan.textContent=opisAkcji
  const czekanie=setTimeout(()=>{
    if(stan.textContent===opisAkcji)stan.textContent=opisAkcji==='Zapisywanie…'?'Czekam na potwierdzenie zapisu. Nie zamykaj karty.':'Wczytuję dane…'
  },1300)
  root.inert=pasek.inert=true
  if(skroty)skroty.inert=true
  const nr=generacja
  const zmiany=lokalny?null:dziennikEkranu()
  zapisWCzynnosci=zapisanoWCzynnosci=false
  try{
    const komunikat=await akcja()
    pilnujPol()
    stan.textContent=typeof komunikat==='string'?komunikat:''
  }catch(e){
    // Zgubiona odpowiedź, źle wypełnione pole i cudzy zapis w międzyczasie nie zabierają ekranu ani tego, co ktoś wpisał.
    // Warunki: nic nie zostało jeszcze przerysowane i serwer potwierdza ten sam dostęp.
    const mimoOdmowy={'400':'Serwer nie przyjął tych danych. Popraw pola i zapisz jeszcze raz.','409':'Te dane zmieniły się w międzyczasie i ten zapis nie wszedł. Przed odświeżeniem skopiuj swój tekst. ','429':'Osiągnięto dzienny limit. Spróbuj jutro.'}[e.message]
    const chwilowy=chwilowyBlad(e),pewnyOdczyt=!zapisWCzynnosci,numer=e.numer?' Numer zgłoszenia: '+e.numer+'.':''
    if(zmiany&&chwilowy&&!pewnyOdczyt&&nr===generacja&&ukryjSzkic(true))return
    if(zmiany&&(chwilowy||mimoOdmowy)&&nr===generacja&&sesja){
      zmiany.cofnij()
      const wlasny=chwilowy&&wlasnyWidok()
      if(wlasny||await Promise.race([tenSamDostep(),new Promise(ok=>setTimeout(ok,6000,false))])){
        if(chwilowy&&pewnyOdczyt){
          stan.textContent=!odczyt?NIEWYSLANE+numer:brakSieci(e)&&wlasny?OSTATNI:(e.message==='500'?'Serwer zgłosił błąd':'Serwer nie odpowiedział na czas')+'. Widzisz poprzedni ekran.'+numer+' '
          if(odczyt&&stan.textContent!==OSTATNI)przycisk(stan,'Spróbuj ponownie',akcja)
          return
        }
        stan.textContent=mimoOdmowy??'Połączenie na chwilę zniknęło i nie wiem, czy to się zapisało. Sprawdź, zanim spróbujesz drugi raz.'+numer+' '
        if(!['400','429'].includes(e.message))przycisk(stan,mimoOdmowy?'Pokaż aktualne dane':'Sprawdź teraz',async()=>{await tutaj();return 'To jest stan zapisany na serwerze.'})
        return
      }
      if(chwilowy&&nr===generacja&&(ukryjSzkic()||schowajWidok()))return
    }
    // Ekran otwierał się od nowa i jeden odczyt się nie udał. Dostęp jest świeżo potwierdzony, więc nawigacja zostaje.
    if(zmiany&&chwilowy&&sesja&&nr!==generacja&&pasek.childNodes.length&&Date.now()-potwierdzony<15000&&Date.now()>=potwierdzony){
      root.replaceChildren()
      stan.textContent=e.message==='500'?'Serwer zgłosił błąd.':'Serwer nie odpowiedział na czas.'
      przycisk(pusty(root,{znak:'uwaga',tytul:'Nie udało się wczytać ekranu',tekst:'Twoje dane są bezpieczne na serwerze.'+numer}),'Spróbuj ponownie',()=>tutaj())
      return
    }
    const pozegnaj=e.message==='401'&&!lokalny?pozegnanie():null
    wyczysc()
    stan.textContent=lokalny?(e.message==='409'?'Zmienił się dzień lub stan zapisu. Odśwież widok.':'Nie można odczytać danych. Sprawdź pamięć i odśwież widok.'):({'429':'Osiągnięto dzienny limit. Spróbuj jutro.','404':'Ta treść nie jest już widoczna.','428':'Ten zapis wymaga Twojej zgody na dane o zdrowiu. Zdecydujesz w Moim koncie, w zakładce Dane o zdrowiu.','503':'Nie można potwierdzić stanu próby. Sprawdź lokalny zapis i uruchom serwer ponownie.','401':'Sesja wygasła. Wybierz konto testowe.','403':'Brak dostępu do tej operacji.','409':'Dane się zmieniły lub przekroczono limit. Odśwież widok.','400':'Sprawdź dane formularza.','500':'Coś zepsuło się po stronie serwera, a nie w Twoich danych. Zanim powtórzysz, sprawdź, czy zmiana już się zapisała.',...(beta?bledyBety:{})})[e.message]??(beta?'Serwer':'Serwer lokalny')+' nie odpowiada. Sprawdź stan przed ponowieniem.'
    if(e.message==='401'){
      stan.textContent=pozegnaj??'Sesja wygasła. Zaloguj się ponownie.'
      glosWorld=null
      delete api.gablota
      sesja=null
      dispatchEvent(new Event('one-wygasla'))
    }
    if(!lokalny&&brakSieci(e))stan.textContent='Brak potwierdzenia z serwera. Po powrocie połączenia odśwież widok i sprawdź zapis przed ponowieniem.'
    const karta=pusty(root,{znak:'uwaga',tytul:e.message==='401'?'Zaloguj się ponownie':!lokalny&&brakSieci(e)?'Sprawdź połączenie':'Nie udało się dokończyć',...(e.numer?{tekst:'Numer zgłoszenia: '+e.numer+'. Podaj go, gdy będziesz pisać o tym problemie. Nie mówi nic o Tobie.'}:{})})
    przycisk(karta,'Odśwież',()=>sesja?pokaz():wejscie())
    if(!lokalny)przycisk(karta,beta?'Zaloguj się':'Wybierz konto',wejscie)
  }finally{
    delete stan.dataset.odczyt
    if(kontrolka)delete kontrolka.dataset.oczekiwanie
    clearTimeout(czekanie);zmiany?.koniec();root.setAttribute('aria-busy','false');blokada=false;root.inert=false;pasek.inert=!!ukryty;if(skroty)skroty.inert=!!ukryty
    const cel=root.pf?.fokus
    if(cel?.isConnected&&!schowek&&!document.hidden){
      delete root.pf.fokus
      cel.tabIndex=-1
      cel.focus({preventScroll:true})
      if(cel.matches('[data-wybrany]'))cel.scrollIntoView({block:'center'})
      else scrollTo(0,0)
    }else if(root.pf&&fokus?.isConnected&&!schowek&&document.activeElement===document.body)fokus.focus({preventScroll:true})
  }
}
// Sesja otwarta na stronie logowania. Przekazujemy ją raz, w tej samej karcie, i od razu kasujemy.
function przekazana(){
  try{
    const s=sessionStorage.getItem('one-wejscie')
    sessionStorage.removeItem('one-wejscie')
    return s
  }catch{return null}
}
async function wejscie(){
  delete api.gablota
  if(lokalny)return pokaz()
  wyczysc()
  if(sesja){
    await api('wyjdz')
    // Wyjście kończy też logowanie na tym urządzeniu. Inaczej następna osoba weszłaby na cudze konto.
    dispatchEvent(new Event('one-wyjscie'))
    if(beta)await import('/bez-internetu.mjs').then(m=>m.usunPlan(),()=>{})
  }
  // Zapamiętana osoba wraca na tej samej stronie (convergence/odnawianie.mjs). Raz na wczytanie: wyjście z konta nie może jej wrócić z powrotem.
  const wraca=globalThis.oneWraca
  delete globalThis.oneWraca
  const wrocila=await wraca
  sesja=przekazana()
  if(sesja)return pokaz()
  // Strona konta już się otwiera.
  if(wrocila)return
  wybrany=null
  wyzerujTrenera()
  const chronione=await api('czyKod')
  // Żywe laboratorium: od razu wybór osoby. Gdy ktoś jest już zalogowany, wraca sam (convergence/odnawianie.mjs).
  if(chronione==='osoby')return (await import('/logowanie.mjs')).pamiec.jest()?null:location.replace('/genesis')
  if(chronione==='konto'){
    el(root,'h1','BiegaMy One')
    el(root,'p','Zaloguj się tym samym kontem, którego używasz w BiegaMy.run.')
    el(root,'a','Zaloguj się','centrum-link').href='/genesis'
    el(root,'a','Poznaj BiegaMy','centrum-link').href='/witaj'
    return
  }
  // Publiczne są tylko stałe fikcyjne persony próby, niezależne od listy kont serwera.
  const konta=Object.keys(nazwy)
  el(root,'small','Środowisko testowe')
  el(root,'h1',document.documentElement.dataset.soul?'Witaj w BiegaMy':'Wybierz perspektywę')
  el(root,'a','Centrum odbioru','centrum-link').href='/odbior'
  el(root,'p',document.documentElement.dataset.soul?'Wybierz rolę na próbę. Zawodnik 02 ma już osiem biegów. Studio otworzysz jako administrator ulic. Wszystkie dane są fikcyjne.':'Wszystkie konta są fikcyjne. Tryb trwały zachowuje plan, zgodę testową, decyzje o imporcie i postęp serii.')
  if(chronione){
    const formularz=el(root,'form','','logowanie')
    const wybor=lista(formularz,'Konto testowe',konta.map(k=>[k,nazwy[k]+' ('+k+')']))
    wybor.name='konto'
    const instrukcja=el(formularz,'p')
    const kod=el(el(formularz,'label','Kod jednorazowy'),'input')
    kod.type='password'
    kod.autocomplete='off'
    kod.spellcheck=false
    kod.required=true
    kod.setAttribute('aria-describedby','waznosc')
    const czas=el(formularz,'span','Kod działa przez 2 minuty od wydania i tylko przy jednym logowaniu.')
    czas.id='waznosc'
    const przycisk=el(formularz,'button','Zaloguj się','glowny')
    przycisk.type='submit'
    const komunikat=el(formularz,'div','','uwaga')
    komunikat.setAttribute('role','alert')
    wybor.onchange=()=>{
      kod.value=''
      komunikat.textContent=''
      instrukcja.textContent='Wpisz w oknie startowym „'+wybor.value+'” i naciśnij Enter. Wklej otrzymany kod tutaj.'
    }
    wybor.onchange()
    formularz.onsubmit=e=>{
      e.preventDefault()
      if(blokada)return
      const wartosc=kod.value.trim()
      kod.value=''
      komunikat.textContent=''
      const konto=wybor.value
      wykonaj(async()=>{
        try{sesja=await api('demo',{konto,kod:wartosc})}
        catch(e){
          if(e.message!=='401')throw e
          komunikat.textContent='Kod jest nieprawidłowy, wykorzystany lub wygasł. Poproś o nowy kod dla wybranego konta.'
          setTimeout(()=>{if(kod.isConnected)kod.focus()})
          return
        }
        await pokaz()
      })
    }
    return
  }
  const grid=el(root,'div','','konta')
  for(const konto of konta)przycisk(grid,nazwy[konto],async()=>{
    sesja=await api('demo',{konto})
    await pokaz()
  })
}
async function zmien(typ,q,tekst){
  await api(typ,q)
  await pokaz()
  return tekst
}
function miara(p,opis,w){
  const d=el(p,'div')
  el(d,'span',opis)
  el(d,'strong',w)
}
const km=m=>(m/1000).toLocaleString('pl-PL',{maximumFractionDigits:2})+' km'
const czas=s=>s>=3600?Math.floor(s/3600)+':'+String(Math.floor(s%3600/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0'):Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
const tempo=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0')+' min/km'
function karta(a){
  const cel=celTygodnia(a)
  if(!cel){
    el(root,'p',a.cel===null&&a.wersjaCelu!==undefined?'Nie masz jeszcze celu na ten tydzień.':'Brak pełnych danych do obliczenia celu.')
    return
  }
  const metry=cel.suma
  const miary=el(root,'div','','miary')
  miara(miary,'Ten tydzień',km(metry))
  miara(miary,'Cel tygodnia',km(a.cel))
  if(a.tempo!==null)miara(miary,'Tempo docelowe',tempo(a.tempo))
  miara(miary,'Ostatnie tętno',a.tetno===null?'Brak danych':a.tetno+' ud./min')
  const postep=el(root,'progress')
  postep.max=a.cel
  postep.value=metry
  postep.setAttribute('aria-label','Realizacja celu tygodniowego')
  el(root,'p',a.metry.length?ileTreningow(a.metry.length)+' · '+cel.procent+'% celu · '+a.metry.map(km).join(' + '):'Brak biegów w tym tygodniu.','sub')
}
const ileTreningow=n=>n+' '+({one:'trening',few:'treningi'}[new Intl.PluralRules('pl').select(n)]??'treningów')
// Cel należy do właściciela profilu. Wcześniejsze tygodnie zachowują cel, który wtedy obowiązywał.
function celZawodnika(a,miejsce=root){
  if(a.wersjaCelu===undefined)return
  const d=el(miejsce,'details','','cel-tygodnia')
  el(d,'summary',a.cel===null?'Ustal cel tygodnia':'Zmień cel tygodnia')
  const r=el(d,'div','','wiersz')
  const pole=el(el(r,'label','Cel tygodnia (km)'),'input')
  pole.type='number'
  pole.min='1'
  pole.max='500'
  pole.step='0.1'
  pole.required=true
  if(a.cel!==null)pole.value=a.cel/1000
  const ustal=(metry,tekst)=>zmien('celTygodnia',{metry,wersja:a.wersjaCelu},tekst)
  przycisk(r,'Zapisz cel',()=>pole.reportValidity()?ustal(Math.round(pole.valueAsNumber*1000),'Nowy cel obowiązuje od tego tygodnia.'):'Podaj od 1 do 500 km.','glowny')
  if(a.cel!==null)przycisk(r,'Usuń cel',()=>ustal(null,'Cel usunięty. Wcześniejsze tygodnie zachowują swój.'))
  const tygodnie=el(d,'div')
  d.ontoggle=async()=>{
    if(!d.open)return
    tygodnie.replaceChildren()
    try{
      for(const w of (await api('celTygodnia',{})).tygodnie){
        const suma=w.metry.reduce((n,m)=>n+m,0)
        el(tygodnie,'p','Tydzień od '+naEkran(w.od)+' · '+km(suma)+(w.cel===null?' · bez celu':' z '+km(w.cel)),'sub')
      }
    }catch{el(tygodnie,'p','Nie udało się pobrać wcześniejszych tygodni. Otwórz ponownie.','sub')}
  }
}
function tydzien(a,dni,zmienDzien,zamien,datowane){
  let wybrany=null,przeciagany=null
  const wybierz=i=>{
    const z=wybrany
    wybrany=z===null?i:null
    dniWidok.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===wybrany)))
    if(z===null)return dni[i]+' · wybierz drugi dzień do zamiany albo ponownie ten sam, aby anulować.'
    if(z===i)return 'Anulowano wybór.'
    wykonaj(()=>zamien(z,i))
  }
  const dniWidok=el(root,'div','','tydzien')
  const plan=a.szkic?.plan??a.plan
  for(const [i,t] of plan.entries()){
    const d=el(dniWidok,'div','',t===a.plan[i]?'':'zmiana')
    const pole=zamien?el(d,'button'):d
    el(pole,'small',dni[i])
    const wpisy=datowane?.[i]??[]
    if(!wpisy.length||t==='Mobilność'&&!wpisy.some(w=>['Dzień wolny',t].includes(w.typ)))el(pole,'b',t||'Bez planu')
    if(wpisy.length)d.classList.add('datowany')
    for(const w of wpisy){
      el(pole,'b',w.typ+(w.minuty?' · '+w.minuty+' min':w.metry?' · '+km(w.metry):''))
      if(w.opis)el(pole,'small',w.opis)
    }
    if(zamien){
      pole.type='button'
      pole.setAttribute('aria-label',dni[i]+' · '+t+' · wybierz do zamiany')
      pole.setAttribute('aria-pressed','false')
      pole.onclick=()=>{
        if(blokada)return
        const tekst=wybierz(i)
        if(tekst)stan.textContent=tekst
      }
      pole.draggable=true
      pole.ondragstart=e=>{
        przeciagany=i
        e.dataTransfer.effectAllowed='move'
        e.dataTransfer.setData('application/x-biegamy-dzien',String(i))
      }
      pole.ondragend=()=>{przeciagany=null}
    }
    if(t!==a.plan[i])el(d,'del',a.plan[i])
    if(zmienDzien){
      d.ondragover=e=>e.preventDefault()
      d.ondrop=e=>{
        e.preventDefault()
        if(przeciagany!==null){
          const z=przeciagany
          przeciagany=null
          if(e.dataTransfer.getData('application/x-biegamy-dzien')===String(z)&&i!==z)wykonaj(()=>zamien(z,i))
          return
        }
        const nazwa=e.dataTransfer.getData('application/x-biegamy-biblioteka')
        if(!nazwa)return
        wykonaj(()=>zmienDzien(i,nazwa))
      }
    }
  }
}
let filtr='',strona=0,wskazany=null,ukladOsob=null,miejsceSprawdzone=false
function wyzerujTrenera(){
  filtr=''
  strona=0
  wskazany=null
  ukladOsob=null
}
async function trener(k){
  let wynik
  try{wynik=await api('pulpit',{cel:wskazany,tekst:filtr,strona,...(ukladOsob?{uklad:ukladOsob}:{})})}
  catch(e){
    if(e.message!=='403')throw e
    // Wybrany zawodnik cofnął zgodę. To nie zamyka pulpitu z resztą zespołu.
    if(wskazany!==null){
      wskazany=null
      el(root,'p','Wybrany wcześniej zawodnik nie udostępnia Ci już planu i treningów.','uwaga')
      return trener(k)
    }
    el(root,'p','Pulpit trenera jest niedostępny w tym zakresie. Możesz zmienić kontekst konta.','uwaga')
    return
  }
  const {osoby,biblioteka,dni,profil:a,liczba,stron,raport}=wynik
  ukladOsob=wynik.uklad??null
  strona=wynik.strona
  if(wynik.odNowa){
    const n=el(root,'p','Lista osób ułożyła się od nowa. Przejrzyj ją od pierwszej strony, żeby nikogo nie pominąć.','uwaga')
    n.role='status'
    if(strona)przycisk(n,'Od pierwszej strony',()=>{strona=0;wskazany=null;return pokaz()})
  }
  if(wynik.brakWskazanej){
    wskazany=null
    el(root,'p','Wybrana wcześniej osoba nie jest już na Twojej liście.'+(a?' Poniżej jest '+a.nazwa+'.':''),'uwaga')
  }
  if(!lokalny&&document.documentElement.hasAttribute('data-heritage')){
    const praca=el(root,'div','','wiersz sig-czyny')
    przycisk(praca,'Poranny przegląd',()=>sekcja('Poranny przegląd'),'glowny')
    przycisk(praca,'Zespół',()=>sekcja('Zespół'))
    przycisk(praca,'Kalendarz',()=>sekcja('Kalendarz'))
    if(document.documentElement.hasAttribute('data-czeslaw'))przycisk(praca,'Wiesław',()=>sekcja('Wiesław'))
    przycisk(praca,'Warsztat planów',()=>sekcja('Warsztat planów'))
    przycisk(praca,'Porównanie zawodników',()=>sekcja('Porównanie zawodników'))
    if(maStudioOs&&k?.studio)przycisk(praca,'Zajęcia w studiu',studioOs)
    let nowe=0
    if(beta){
      nowe=(await api('rozmowy',{})).nowe
      przycisk(praca,'Rozmowy',()=>sekcja('Rozmowy'))
      przycisk(praca,'Zawody',()=>sekcja('Zawody'))
    }
    // Bez zakresu „Ból i dyskomfort” od choćby jednej osoby tego przycisku nie ma.
    // Zgłoszenie, które przyszło po otwarciu pulpitu, pokazuje się samo, najpóźniej po minucie, bez ruszania reszty ekranu (RC14-B).
    const {pilnujBolu}=await import('./widok-bol.mjs')
    await pilnujBolu(el(praca,'span','','bez-ramki'),{api,przycisk},()=>sekcja('Zgłoszenia bólu'))
    const skrot=el(root,'p','','uwaga'),pulpit=el(root,'div','','sig-centrum')
    skrot.dataset.przeglad='skrót'
    // Najpierw zespół i liczby, potem przyciski. Te same liczby zdaniem zostają dla czytnika ekranu.
    pulpit.after(praca)
    // Przegląd jest dodatkiem do planowania. Gdy się nie wczyta, ekran działa dalej, a odmowa dostępu zamyka go jak każda inna.
    const {pulpitTrenera}=await import('./widok-startu.mjs'),brief=await pulpitTrenera(pulpit,{api,przycisk,otworz:sekcja,beta,nowe,studio:maStudioOs&&k?.studio?studioOs:null})
    skrot.textContent=brief?(await import('./widok-trenera.mjs')).skrotBriefu(brief):'Nie udało się przygotować porannego przeglądu. Otwórz go przyciskiem poniżej.'
    skrot.classList.toggle('sig-ukryte',!!brief)
  }
  strona=wynik.strona
  if(stron>1||filtr){
    const pasek=el(root,'div','','wiersz filtr')
    const pole=el(pasek,'input')
    pole.type='search'
    pole.maxLength=60
    pole.placeholder='Nazwa zawodnika'
    pole.setAttribute('aria-label','Szukaj zawodnika')
    pole.value=filtr
    const szukaj=()=>{filtr=pole.value.trim();strona=0;wskazany=ukladOsob=null;return pokaz()}
    pole.onkeydown=e=>{if(e.key==='Enter')wykonaj(szukaj)}
    przycisk(pasek,'Szukaj',szukaj)
    if(filtr)przycisk(pasek,'Pokaż wszystkich',()=>{wyzerujTrenera();return pokaz()})
    el(pasek,'span','Wyniki · '+liczba)
    if(strona>0)przycisk(pasek,'Poprzednia',()=>{strona--;wskazany=null;return pokaz()})
    if(stron>1)el(pasek,'span',(strona+1)+' / '+stron)
    if(strona+1<stron)przycisk(pasek,'Następna',()=>{strona++;wskazany=null;return pokaz()})
  }
  if(!a){
    el(root,'p',filtr?'Nie znaleziono zawodnika.':'Nie ma aktywnych zgód na analizę.')
    return
  }
  wskazany=a.id
  // Po odświeżeniu strony pulpit wraca do tej samej osoby i strony listy (miejsce-trenera.mjs).
  root.miejsce=()=>({typ:'Planowanie',cel:wskazany,zespol:{strona,uklad:ukladOsob}})
  const zawodnicy=el(root,'div','','zakladki')
  for(const x of osoby){
    const b=przycisk(zawodnicy,x.nazwa,()=>{wskazany=x.id;return pokaz()})
    b.setAttribute('aria-pressed',String(x.id===a.id))
  }
  karta(a)
  if(raport){
    const biegi=await api('raportBiegu',{cel:a.id})
    if(biegi.wersja)podsumowanieBiegu(root,biegi)
  }
  const czyny=el(root,'div','','sig-czyny')
  if(raport&&a.zakresy?.plan!==false&&document.documentElement.hasAttribute('data-heritage'))przycisk(czyny,'Plan i wykonanie',()=>sekcja('Plan i wykonanie',a.id))
  if(raport&&a.zakresy?.plan!==false&&document.documentElement.hasAttribute('data-heritage'))przycisk(czyny,'Notatki i bloki',()=>sekcja('Notatki i bloki',a.id))
  if(raport&&beta&&a.zakresy?.plan!==false&&a.zakresy?.treningi!==false)przycisk(czyny,'Starty zawodnika',()=>sekcja('Starty zawodnika',a.id))
  if(raport&&a.zakresy?.zywienie===true&&document.documentElement.hasAttribute('data-heritage'))przycisk(czyny,'Dieta zawodnika',()=>sekcja('Dieta zawodnika',a.id))
  if(raport&&a.zakresy?.bol===true&&a.zakresy?.treningi!==false&&document.documentElement.hasAttribute('data-heritage'))przycisk(czyny,'Ból i dyskomfort',()=>sekcja('Ból i dyskomfort',a.id))
  if(raport&&a.zakresy?.plan!==false&&a.zakresy?.treningi!==false&&document.documentElement.hasAttribute('data-heritage'))przycisk(czyny,'Profil sportowy',()=>sekcja('Profil sportowy',a.id))
  if(raport&&a.zakresy?.plan!==false&&document.documentElement.hasAttribute('data-heritage'))przycisk(czyny,'Forma i analiza',()=>sekcja('Forma i analiza',a.id))
  if(raport&&document.documentElement.hasAttribute('data-heritage'))przycisk(czyny,'Dziennik treningów',()=>sekcja('Dziennik treningów',a.id))
  if(raport)przycisk(czyny,'Raport sezonu',()=>sekcja('Raport sezonu',a.id))
  if(raport)przycisk(czyny,'Analiza serii',()=>sekcja('Historia',a.id))
  if(raport)przycisk(czyny,'Wiadomości',()=>sekcja('Wiadomości',a.id))
  const wpisy=raport?.serie.flatMap((n,i)=>n?[dni[i]+' '+n+'/16']:[])??[]
  if(wpisy.length)el(root,'p','Mobilność · ręczne potwierdzenia · '+wpisy.join(', '))
  if(a.zakresy?.plan===false){
    el(root,'p','Brak zgody na odczyt planu.','uwaga')
    return
  }
  if(!lokalny)czyny.prepend(przycisk(czyny,'Kalendarz treningowy',()=>sekcja('Plan treningowy',a.id),'glowny'))
  if(wynik.jedenPlan)return tydzienKalendarza(a,dni,wynik.jedenPlan)
  const h=el(root,'div','','wiersz')
  el(h,'h2',a.szkic?'Podgląd zmiany':'Plan tygodnia')
  el(h,'span','Wersja '+a.wersja)
  const baza={cel:a.id,wersja:a.wersja}
  const szkic=(dzien,trening)=>a.plan[dzien]===trening?'Ten trening jest już w planie.':zmien('szkic',{...baza,z:a.id,wersjaZ:a.wersja,dzien,trening},'Szkic czeka na decyzję. Plan zawodnika bez zmian.')
  const zamien=(i,j)=>{
    if(a.plan[i]===a.plan[j])return 'Wybierz dwa dni z różnymi treningami.'
    return zmien('szkic',{...baza,z:a.id,wersjaZ:a.wersja,dzien:i,przenies:j},'Sprawdź zamianę w szkicu.')
  }
  if(!a.szkic)el(root,'p','Wybierz dwa dni lub przeciągnij trening na inny dzień. Zamianę zobaczysz w szkicu.','sub')
  tydzien(a,dni,a.szkic?null:szkic,a.szkic?null:zamien)
  const r=el(root,'div','','wiersz')
  if(a.szkic){
    przycisk(r,'Zatwierdź zmianę',()=>zmien('zatwierdz',baza,'Plan zatwierdzony.'),'glowny')
    przycisk(r,'Odrzuć',()=>zmien('odrzuc',baza,'Odrzucono szkic.'))
  }else{
    const dzien=lista(r,'Dzień',dni.map((x,i)=>[i,x]))
    const trening=lista(r,'Trening',biblioteka.map(x=>[x,x]),'Mobilność')
    przycisk(r,'Przygotuj szkic',()=>szkic(+dzien.value,trening.value),'glowny')
    const przenies=lista(r,'Zamień z',dni.map((x,i)=>[i,x]),'1')
    przycisk(r,'Zamień dni',()=>zamien(+dzien.value,+przenies.value))
    const wyborZrodla=(kontener,inne)=>{
      if(!inne.length)return
      const z=lista(kontener,'Kopiuj tydzień od',inne.map(x=>[x.id,x.nazwa]))
      przycisk(kontener,'Kopiuj do szkicu',()=>zmien('szkic',{...baza,z:z.value,wersjaZ:inne.find(x=>x.id===z.value).wersja,caly:true},'Skopiowano układ tygodnia. Tempo i cel bez zmian.'))
    }
    if(stron>1||filtr){
      const blok=el(root,'details')
      el(blok,'summary','Kopiuj tydzień od innego zawodnika')
      const szukaj=el(blok,'div','','wiersz')
      const tekst=el(el(szukaj,'label','Szukaj źródła planu'),'input')
      tekst.type='search'
      tekst.maxLength=60
      const opcje=el(blok,'div','','wiersz')
      const wyniki=async nr=>{
        const w=await api('pulpit',{tekst:tekst.value.trim(),strona:nr})
        opcje.replaceChildren()
        const inne=w.osoby.filter(x=>x.id!==a.id)
        wyborZrodla(opcje,inne)
        if(!inne.length)el(opcje,'p','Na tej stronie nie ma innego zawodnika.')
        if(w.strona>0)przycisk(opcje,'Poprzednie źródła',()=>wyniki(w.strona-1))
        if(w.strona+1<w.stron)przycisk(opcje,'Kolejne źródła',()=>wyniki(w.strona+1))
      }
      tekst.oninput=()=>opcje.replaceChildren()
      tekst.onkeydown=e=>{if(e.key==='Enter')wykonaj(()=>wyniki(0))}
      przycisk(szukaj,'Znajdź tydzień',()=>wyniki(0))
    }else wyborZrodla(r,osoby.filter(x=>x.id!==a.id))
    const polka=el(root,'div','','biblioteka')
    el(polka,'span','Przeciągnij na dzień')
    for(const t of biblioteka){
      const n=el(polka,'b',t)
      n.draggable=true
      n.ondragstart=e=>e.dataTransfer.setData('application/x-biegamy-biblioteka',t)
    }
  }
  const realizacja=celTygodnia(a)
  const uwaga=!realizacja?'Nie można obliczyć postępu.':a.tetno===null?'Brakuje tętna z ostatniego treningu. Porównaj odczucia przed zmianą planu.':realizacja.pozostalo===0?'Cel tygodnia osiągnięty.':'W tym tygodniu do celu brakuje '+km(realizacja.pozostalo)+'. To podsumowanie, nie dodatkowe zadanie.'
  el(root,'p',uwaga,'uwaga')
  for(const h of a.historia.slice(-4).reverse()) el(root,'p','Wersja '+h.wersja+' · '+(h.typ==='zatwierdz'?'Zatwierdzono':'Odrzucono')+' · '+h.propozycja.join(' / '),'sub')
}
// Przy prawdziwych kontach trener ma jeden plan. Ten ekran tylko go pokazuje, a zmiany wprowadza się w kalendarzu.
async function tydzienKalendarza(a,dni,od){
  const {plan,wersja}=(await api('historiaBiegow',{cel:a.id,kalendarz:true})).biegi
  // Dzień, w którym zawodnik zaplanował coś sam, nie może wyglądać na pusty. Bez zgody na plan i treningi trener tego nie dostaje.
  const wlasne=await api('tydzienPlanu',{cel:a.id,od}).then(t=>t.jednostki.filter(j=>j.autor==='zawodnik'),e=>{if(e.message!=='403')throw e;return []})
  const wpisy=dni.map((_,i)=>{
    const data=new Date(Date.parse(od)+i*86400000).toISOString().slice(0,10)
    return [...plan.filter(w=>w.data===data),...wlasne.filter(w=>w.data===data).map(w=>({...w,opis:['Dopisany przez zawodnika',w.opis].filter(Boolean).join(' · ')}))]
  })
  const h=el(root,'div','','wiersz')
  el(h,'h2','Plan tygodnia')
  el(h,'span',beta?'Od '+dzienWpisu(od):'Od '+od+' · wersja '+wersja)
  tydzien(a,dni,null,null,wpisy)
  el(root,'p',wlasne.length?'Plan od Ciebie i treningi, które zawodnik dopisał sobie sam. Swój plan zmienisz w kalendarzu treningowym.':
    wpisy.some(d=>d.length)?'Zawodnik widzi ten plan w swoim tygodniu. Zmienisz go w kalendarzu treningowym.':
    'Ten tydzień jest pusty. Zaplanuj go w kalendarzu treningowym, a zawodnik zobaczy to samo.','sub')
}
// Moderatorem jest osoba wyznaczona, w dowolnej roli. Bez wyznaczenia przycisku nie ma nikt.
async function wejscieModeracji(){
  if(!lokalny&&document.documentElement.hasAttribute('data-heritage')&&
    (await api('heritage',{typ:'uprawnienia'})).moderacja)przycisk(root,'Moderacja',()=>sekcja('Moderacja'))
}
// Liczba, którą obsługa widzi na ekranie, idzie z poleceniem. Drugie kliknięcie nie doda karnetu jeszcze raz.
function karnet(k){
  const d=el(root,'details','','karnet')
  // Karnety prowadzi Studio OS. Te wejścia to osobny, starszy licznik, a zero nie znaczy, że klient nie ma wstępu.
  el(d,'summary',(maStudioOs?'Pojedyncze wejścia poza karnetem · ':'Wejścia na karnecie · ')+k.wejscia)
  const r=el(d,'div','','wiersz')
  const pole=el(el(r,'label','Liczba wejść'),'input')
  pole.type='number'
  pole.min=1
  pole.max=100
  pole.value=10
  pole.required=true
  const nadaj=(znak,tekst)=>pole.reportValidity()?zmien('przyznajWejscia',{klient:k.id,ile:znak*pole.valueAsNumber,wejscia:k.wejscia},tekst):'Podaj od 1 do 100 wejść.'
  przycisk(r,'Dodaj wejścia',()=>nadaj(1,'Dodano wejścia. To zapis w studiu, bez płatności.'),'glowny')
  if(k.wejscia)przycisk(r,'Odejmij wejścia',()=>pole.valueAsNumber>k.wejscia?'Na karnecie jest mniej wejść.':nadaj(-1,'Odjęto wejścia.'))
}
function noweZajecia(miejsca){
  const d=el(root,'details','','nowe-zajecia')
  el(d,'summary','Dodaj zajęcia')
  el(d,'p','Nazwa, godzina i liczba miejsc. Dni wybierzesz potem, w cotygodniowym cyklu.')
  const r=el(d,'div','','wiersz')
  const pole=(nazwa,typ,opcje)=>Object.assign(el(el(r,'label',nazwa),'input'),{type:typ,required:true,...opcje})
  const nazwa=pole('Nazwa zajęć','text',{maxLength:60}),godzina=pole('Godzina','time',{}),limit=pole('Liczba miejsc','number',{min:1,max:200,value:8})
  const miejsce=miejsca.length>1?lista(r,'Sala',miejsca.map(m=>[m.id,m.nazwa])):{value:miejsca[0].id}
  przycisk(r,'Dodaj zajęcia',async()=>{
    if(![nazwa,godzina,limit].every(p=>p.reportValidity()))return 'Uzupełnij nazwę, godzinę i liczbę miejsc.'
    let utworzony
    try{utworzony=await api('noweZajecia',{nazwa:nazwa.value.trim(),godzina:godzina.value,limit:limit.valueAsNumber,miejsce:miejsce.value})}
    catch(e){
      if(e.message==='400')return 'W nazwie użyj liter, cyfr, spacji i znaków . , ( ) + / -'
      if(e.message!=='409')throw e
      return 'Takie zajęcia o tej godzinie już są w grafiku.'
    }
    await pokaz()
    const cykl=root.querySelector('.cykl-grafiku')
    const wybor=cykl?.querySelector('select')
    if(wybor&&Array.from(wybor.options).some(o=>o.value===utworzony.zajecia)){
      wybor.value=utworzony.zajecia
      cykl.open=true
      cykl.querySelector('input[type=date]').focus()
    }
    return 'Dodano zajęcia. Teraz wybierz dni, w których się odbywają.'
  },'glowny')
}
async function studio(k){
  const s=await api('studio')
  const wl=k.rola==='wlasciciel'
  if(maStudioOs)(await import('./widok-startu.mjs')).drzwiPracy(root,{wykonaj,otworz:sekcja,studio:studioOs,czeslaw:['wlasciciel','pracownik'].includes(k.rola)})
  await wejscieModeracji()
  const czyny=el(root,'div','','sig-czyny')
  const {zamkniety}=lokalny?{}:await import('./laboratorium.mjs'),prowadzacy=!zamkniety?.('Wiesław prowadzi ćwiczenia')
  if(s.obsluga&&prowadzacy)przycisk(czyny,'Oprowadź gościa',async()=>{
    zamknijModul()
    const kontrola=otwarty=new AbortController()
    const {prezentacja}=await import('/pokaz.mjs')
    if(!kontrola.signal.aborted)prezentacja({root,el,lista,api,powrot:()=>wykonaj(pokaz),
      sygnal:kontrola.signal,stanowiska:s.stanowiska.map(w=>w.id)})
  })
  if(wl&&prowadzacy)przycisk(czyny,'Podcast Studio',async()=>{
    zamknijModul()
    const {podcast}=await import('/podcast.mjs')
    otwarty=new AbortController()
    await podcast({root,el,przycisk,lista,api,pokaz,sygnal:otwarty.signal})
  })
  const skroty=el(root,'div','','sig-skroty')
  const skrot=cel=>{
    const link=el(skroty,'a',cel.textContent)
    cel.id='studio-'+skroty.childElementCount
    cel.tabIndex=-1
    link.href='#'+cel.id
  }
  const m=el(root,'div','','miary')
  if(s.obsluga)miara(m,'Karnety',s.klienci.length)
  if(s.obsluga)miara(m,'Obecności',s.zajecia.reduce((v,z)=>v+z.obecni.length,0))
  if(!beta||s.sprzet.length)miara(m,'Urządzenia w symulacji',s.sprzet.length)
  if(s.stanowiska.length)miara(m,'Wolne maszyny',s.stanowiska.filter(x=>x.wolne).length+' z '+s.stanowiska.length)
  miara(m,'Pakiet',s.pakiet)
  if(wl&&!lokalny)(await import('/widok-startu.mjs')).krokiStudia(el(root,'div','','sig-centrum'),s,{wykonaj,pokazMiejsce:q=>{const d=root.querySelector(q)??root.querySelector('.nowe-zajecia');if(d){d.open=true;d.scrollIntoView({block:'start'})}}})
  if(s.obsluga){
    const kto=s.klienci.length?lista(root,'Klient',s.klienci.map(x=>[x.id,x.nazwa+(maStudioOs&&!x.wejscia?'':' · wejścia '+x.wejscia)])):null
    if(kto){
      if(s.klienci.some(x=>x.id===wybrany)) kto.value=wybrany
      kto.onchange=()=>{wybrany=kto.value;wykonaj(pokaz)}
      karnet(s.klienci.find(x=>x.id===kto.value))
    }else el(root,'p','Brak klientów w tej lokalizacji. Grafik możesz przygotować wcześniej.')
    skrot(el(root,'h2','Grafik zajęć'))
    el(root,'p',s.trwale?'Rezerwacje, wejścia i raporty wizyt zostają na tym serwerze.':'Rezerwacje i raporty próbne są dostępne do restartu serwera.')
    if(wl&&s.trwale)noweZajecia(s.miejsca)
    const wzory=s.zajecia.filter(x=>!x.data)
    if(wl&&!wzory.length)el(root,'p','Zacznij od dodania zajęć. Potem wybierzesz dni, w których się odbywają.')
    if(wl&&s.trwale&&wzory.length){
      const cykl=el(root,'details','','cykl-grafiku')
      el(cykl,'summary','Dodaj cotygodniowe zajęcia')
      el(cykl,'p','Wybierz wzór i pierwszą datę. Godzina obowiązuje w Polsce, także po zmianie czasu. Wyłącz pojedyncze dni przed zapisem.')
      const r=el(cykl,'div','','wiersz')
      const wzor=lista(r,'Wzór',wzory.map(x=>[x.id,x.nazwa+' · '+x.godzina+' · miejsc '+x.limit]))
      const data=el(el(r,'label','Pierwszy termin'),'input')
      data.type='date'
      data.min=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
      data.max='2099-12-31'
      data.required=true
      const ile=el(el(r,'label','Liczba tygodni (1–12)'),'input')
      ile.type='number'
      ile.min=1
      ile.max=12
      ile.value=4
      ile.required=true
      const decyzja=el(cykl,'div')
      r.oninput=()=>decyzja.replaceChildren()
      przycisk(r,'Pokaż terminy',()=>{
        decyzja.replaceChildren()
        if(!data.value||data.value<data.min||data.value>data.max||!ile.validity.valid)return 'Sprawdź datę i liczbę tygodni.'
        const q={od:data.value,wzor:wzor.value,tygodnie:ile.valueAsNumber}
        const pola=el(decyzja,'div','','wiersz')
        const terminy=[]
        for(let i=0;i<q.tygodnie;i++){
          const dzien=new Date(data.valueAsNumber+i*7*86400000).toISOString().slice(0,10)
          if(dzien>data.max){decyzja.replaceChildren();return 'Cykl wykracza poza rok 2099.'}
          const l=el(pola,'label','','termin-cyklu')
          const pole=el(l,'input')
          pole.type='checkbox'
          pole.checked=true
          l.append(new Date(dzien+'T12:00Z').toLocaleDateString('pl-PL',{timeZone:'Europe/Warsaw',weekday:'short'})+' · '+dzien)
          terminy.push([dzien,pole])
        }
        przycisk(decyzja,'Zapisz wybrane terminy',async()=>{
          const wyjatki=terminy.filter(([,p])=>!p.checked).map(([data])=>data)
          if(wyjatki.length===q.tygodnie)return 'Wybierz co najmniej jeden termin.'
          try{
            const wynik=await api('cyklGrafiku',{...q,wyjatki})
            await pokaz()
            return wynik.dodano?'Dodano do grafiku · '+wynik.dodano:'Ten cykl został już zapisany.'
          }catch(e){
            if(e.message!=='409')throw e
            return 'Sprawdź zajęte daty, początek cyklu i limit grafiku. Nie dodano terminów.'
          }
        },'glowny')
      })
    }
    const kolejnosc=(a,b)=>(a.data??'').localeCompare(b.data??'')||a.godzina.localeCompare(b.godzina)
    const widoczne=s.zajecia.filter(z=>wl||!z.wzor)
    const minione=widoczne.filter(z=>z.archiwalny).sort((a,b)=>kolejnosc(b,a))
    const biezace=widoczne.filter(z=>!z.archiwalny).sort(kolejnosc)
    // Grafik sięga wielu tygodni naprzód. W Becie widać dwa najbliższe, a dalsze terminy czekają zwinięte.
    const za=dniOdDzis(14),dalsze=new Set(beta?biezace.filter(z=>z.data&&z.data>za):[])
    if(dalsze.size<=10)dalsze.clear()
    let archiwum,pozniej
    for(const z of [...biezace,...minione]){
      if(z.archiwalny&&!archiwum){
        archiwum=el(root,'details')
        el(archiwum,'summary','Archiwum terminów ('+minione.length+')')
      }
      if(dalsze.has(z)&&!pozniej){
        pozniej=el(root,'details')
        el(pozniej,'summary','Dalsze terminy · '+dalsze.size)
      }
      const d=el(archiwum??(dalsze.has(z)?pozniej:root),'div','','linia')
      if(z.data)d.dataset.dzien=z.data
      el(d,'b',(z.data?dzienWpisu(z.data)+' · ':'')+z.godzina+'   '+z.nazwa)
      if(z.wzor){
        el(d,'span','Wzór zajęć · miejsc '+z.limit)
        const usun=el(d,'details')
        el(usun,'summary','Usuń wzór')
        el(usun,'p','Zapisane już terminy zostają w grafiku.')
        przycisk(usun,'Potwierdź usunięcie · '+z.nazwa,()=>zmien('usunZajecia',{zajecia:z.id},'Wzór usunięty.'))
        continue
      }
      if(z.odwolany){el(d,'span','Termin odwołany');continue}
      const poTerminie=z.data&&z.data<z.dzis
      if(poTerminie)el(d,'span','Termin minął')
      if(wl&&z.data&&!poTerminie&&!z.lista.length&&!z.kolejka?.length){
        const odwolaj=el(d,'details')
        el(odwolaj,'summary','Odwołaj pusty termin')
        przycisk(odwolaj,'Potwierdź odwołanie · '+dzienWpisu(z.data),()=>zmien('odwolajTermin',{zajecia:z.id},'Termin odwołany.'))
      }
      el(d,'span','Zajęte miejsca · '+z.lista.length+'/'+z.limit)
      if(z.kolejka?.length){
        el(d,'span','Oczekujący · '+z.kolejka.length)
        if(z.kolejka.includes(kto?.value))el(d,'strong','Pozycja na liście · '+(z.kolejka.indexOf(kto.value)+1))
      }
      if(!kto)continue
      const dane={klient:kto.value,zajecia:z.id,cykl:Object.hasOwn(z.cykle,kto.value)?z.cykle[kto.value]:0}
      if(z.obecni.includes(kto.value)){
        el(d,'strong','Obecność zapisana')
        const sesja=z.sesje?.find(w=>w.klient===kto.value)
        const wybor=s.stanowiska.filter(x=>x.miejsce===z.miejsce)
        if(sesja?.stanowisko)el(d,'span','Stanowisko · '+wybor.find(x=>x.id===sesja.stanowisko).nazwa)
        if(!sesja&&poTerminie){el(d,'span','Bez rozpoczętej sesji');continue}
        if(!sesja){
          let pole
          if(wybor.length){
            const menu=el(d,'div')
            pole=lista(menu,'Miejsce na czas wizyty',[['','Bez stanowiska'],...wybor.map(x=>[x.id,x.nazwa+(x.wolne?'':' · zajęte')])])
            wybor.forEach((x,i)=>pole.options[i+1].disabled=!x.wolne)
            el(menu,'p','Tylko rezerwacja miejsca. Urządzenie pozostaje wyłączone.','sub')
          }
          przycisk(d,'Rozpocznij sesję',()=>{
            const stanowisko=pole?.value
            return zmien('rozpocznij',stanowisko?{...dane,stanowisko}:dane,'Sesja trwa.')
          })
        }
        else if(sesja.koniec===null)przycisk(d,'Zakończ sesję',()=>zmien('zakoncz',dane,'Sesja zakończona.'))
        else el(d,'strong','Raport wizyty · '+Math.floor((sesja.koniec-sesja.start)/1000)+' s · 1 wejście')
      }
      else if(z.lista.includes(kto.value)){
        if(!z.data||z.data===z.dzis)przycisk(d,'Potwierdź wejście',()=>zmien('obecnosc',dane,'Zapisano wizytę i odjęto jedno wejście.'),'glowny')
        if(z.data&&z.data>z.dzis)el(d,'span','Wejście w dniu wizyty')
        const rezygnacja=el(d,'details')
        el(rezygnacja,'summary','Odwołaj rezerwację')
        rezygnacja.ontoggle=()=>{
          if(rezygnacja.open&&stan.textContent==='Rezerwacja zapisana.')stan.textContent=''
        }
        el(rezygnacja,'p',kto.selectedOptions[0].textContent+' · '+z.nazwa+' · '+(z.data?dzienWpisu(z.data)+' · ':'')+z.godzina)
        przycisk(rezygnacja,'Zwolnij miejsce',()=>zmien('zwolnij',dane,'Miejsce zwolnione. Stan karnetu bez zmian.'))
      }
      else if(poTerminie)continue
      else if(z.lista.length<z.limit)przycisk(d,'Zarezerwuj',()=>zmien('rezerwuj',dane,'Rezerwacja zapisana.'))
      else el(d,'span','Brak miejsc')
    }
  }else el(root,'p','Zarządzanie stanowiskami · rezerwacje i obsługę klientów prowadzi recepcja.')
  skrot(el(root,'h2','Stanowiska'))
  if(beta&&!s.sprzet.length)el(root,'p',maStudioOs?'Stanowiska, sprzęt i serwis prowadzisz w Studio OS. Wejście jest na górze tej strony.':'Nie ma jeszcze stanowisk.','sub')
  for(const u of s.sprzet){
    const d=el(root,'div','','linia')
    el(d,'b',u.typ)
    el(d,'span',s.miejsca.find(m=>m.id===u.miejsce).nazwa+' · v'+u.wersja+' · '+(u.online?'Połączono w symulacji':'Odłączone'))
    if(k.rola!=='pracownik')przycisk(d,u.online?'Odłącz':'Symuluj parowanie',()=>zmien(u.online?'uniewaznij':'symuluj',{id:u.id},'Zmieniono status symulatora. Sprzęt pozostaje wyłączony.'))
  }
  if(s.personalizacja&&k.rola!=='pracownik'){
    const d=el(root,'div','','wiersz')
    const napis=el(el(d,'label','Powitanie'),'input')
    napis.value=s.marka.powitanie
    napis.maxLength=60
    const kolor=el(el(d,'label','Akcent'),'input')
    kolor.type='color'
    kolor.value=s.marka.kolor
    przycisk(d,'Zapisz wygląd',()=>zmien('branding',{kolor:kolor.value,powitanie:napis.value,wersja:s.wersja},'Zapisano wygląd organizacji.'))
  }
  if(wl){
    const d=el(root,'div','','wiersz')
    przycisk(d,'Wykorzystanie pakietu',async()=>{
      const v=await api('rozlicz')
      return (beta?'Wykorzystanie, bez płatności · ':'Symulacja bez płatności · ')+Object.keys(v.limity).map(x=>x+' '+v.wykorzystanie[x]+'/'+v.limity[x]).join(' · ')
    })
    // Ludzi, role i zaproszenia prowadzi Moje konto. Tu zostają tylko przyciski próby.
    if(beta)el(d,'a','Ludzie i role','centrum-link').href='/genesis#konto'
    for(const konto of beta?[]:s.wstrzymane){
      przycisk(d,'Przywróć członkostwo · '+nazwy[konto],async()=>await pytanie('Przywrócić początkowe role w tej organizacji? Zgoda na analizę pozostanie wyłączona.')?
        zmien('przywrocDemo',{konto},'Przywrócono członkostwo testowe.'):null)
    }
    if(!beta&&s.czlonkowie.length){
      const kto=lista(d,'Członkostwo',s.czlonkowie.map(x=>[x,nazwy[x]]))
      przycisk(d,'Odbierz dostęp',async()=>await pytanie(s.trwale?'Odebrać dostęp w tym studiu również po restarcie?':'Odebrać dostęp w tym studiu do restartu próby?')?zmien('odwolaj',{konto:kto.value},'Dostęp odwołany.'):null)
    }
  }
}
async function operator(){
  if(maStudioOs)przycisk(root,'Studio OS · pakiety funkcji',studioOs)
  const {organizacje,katalog,dziennik}=await api('platforma')
  el(root,'p',(beta?'Zmiana pakietu':'Pakiety testowe. Zmiana')+' kończy sesje organizacji. Nie pobieramy opłat.')
  for(const o of organizacje){
    const d=el(root,'div','','linia')
    el(d,'b',o.nazwa)
    el(d,'span','Stanowiska · '+o.zuzycie.urzadzenia+'   /   Trenerzy · '+o.zuzycie.trenerzy)
    const p=lista(d,'Pakiet',katalog.map(x=>[x.id,x.nazwa]),o.pakiet)
    const b=przycisk(d,'Zastosuj',()=>zmien('pakiet',{org:o.id,pakiet:p.value,wersja:o.wersja},beta?'Zmieniono pakiet.':'Zmieniono pakiet testowy.'))
    b.disabled=true
    p.onchange=()=>b.disabled=p.value===o.pakiet
  }
  el(root,'h2','Dziennik operatora')
  for(const e of dziennik.reverse()) el(root,'p',new Date(e.kiedy).toLocaleTimeString('pl-PL')+' · '+(e.typ==='otwarcie'?'Otwarcie panelu':e.typ))
}
function podsumowanieBiegu(kontener,{cel,wpisy,raport,para}){
  const wynik=celTygodnia({cel,metry:wpisy.filter(w=>!w.wersja).map(w=>w.metry)})
  const opis=el(kontener,'section','','uwaga')
  el(opis,'b',wpisy.some(w=>w.wersja)?(beta?'Dziennik biegów':'Dziennik lokalny')+' · wszystkie daty':'Import próbny · 1 stycznia 2026')
  if(para){
    el(opis,'p','Porównanie źródeł wymaga decyzji zawodnika.')
    return
  }
  el(opis,'p','Dystans · '+km(raport.metry)+'   /   Tempo w ruchu · '+(raport.tempo===null?'brak danych':tempo(Math.round(raport.tempo))))
  for(const w of wpisy)if(w.nazwa)el(opis,'p',w.nazwa+' · '+czas(w.czas)+' łącznie · '+(w.ruch>0?czas(w.ruch)+' ruchu':'brak czasu ruchu'))
  if(wynik&&wpisy.some(w=>!w.wersja))el(opis,'p','Wkład do celu w tygodniu importu · '+wynik.procent+'% z '+km(cel))
}
// Próby poza Betą czytają dzień w zapisie RRRR-MM-DD, więc tam zostaje bez zmian.
const dniOdDzis=n=>{const d=new Date(new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})+'T12:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
const dzienWpisu=d=>!beta?d:new Date(d+'T12:00Z').toLocaleDateString('pl-PL',{weekday:'short',day:'numeric',month:'long',...(d.slice(0,4)===String(new Date().getFullYear())?{}:{year:'numeric'}),timeZone:'UTC'})
// Prawdziwy dziennik rośnie z każdym biegiem: najnowsze na górze, po dziesięć, z datą. Próbki mają stały układ.
function edytujImport(d,{historia,wersja},od=0){
  const prawdziwy=historia.every(w=>w.wersje[0].dostawca),na=10
  const biegi=prawdziwy?[...historia].sort((a,b)=>b.dzien.localeCompare(a.dzien)):historia
  for(const w of prawdziwy?biegi.slice(od,od+na):biegi){
    const stan=w.wersje.at(-1)
    const blok=el(d,'details')
    blok.dataset.dzien=w.dzien
    if(w.dostawca==='fit'){
      el(blok,'summary','FIT · '+w.dzien+' · '+(stan.aktywny?km(stan.metry):'wycofano'))
      for(const z of w.wersje)el(blok,'p',z.wersja+'. '+z.typ+' · '+km(z.metry)+' · '+czas(z.czas)+' · plan '+z.bieg+' · wersja '+z.plan)
      el(blok,'p','Korektę lub wycofanie przypisania wykonasz w historii, w odcinkach biegu.')
      continue
    }
    const nazwa=w.dostawca==='reczny'?'Wpis ręczny':w.dostawca==='gpx'?'GPX · szacunek':w.dostawca==='telefon'?'Telefon':w.dostawca==='biegamy'?'BiegaMy.run':'Zegarek'
    // Dzień i kilometry najpierw. O wersji człowiek dowiaduje się tylko wtedy, gdy coś poprawił.
    el(blok,'summary',prawdziwy&&beta?dzienWpisu(w.dzien)+' · '+(stan.aktywny?km(stan.metry):'wycofano')+' · '+nazwa+(stan.wersja>1?' · poprawiony':''):nazwa+(prawdziwy?' · '+w.dzien:'')+' · '+(stan.aktywny?km(stan.metry):'wycofano')+' · wersja '+stan.wersja)
    el(blok,'p',beta?'Data aktywności · '+dzienWpisu(w.dzien):'Data aktywności · '+w.dzien+' · Identyfikator wpisu · '+w.id)
    for(const z of w.wersje){
      const przypisanie=z.przypisanie?'Przypisanie do biegu nr '+z.przypisanie.id+' · wersja '+z.przypisanie.wersja:'Odłączenie od planu'
      const opis={przypisanie,import:'Import',wycofaj:'Wycofanie',przywroc:'Przywrócenie',dystans:'Korekta',opis:'Nazwa i czas'}
      el(blok,'p',z.wersja+'. '+opis[z.typ]+' · '+km(z.metry)+(z.nazwa?' · '+z.nazwa:'')+
        ' · '+czas(z.czas)+' łącznie · '+(z.ruch>0?czas(z.ruch)+' ruchu':'brak czasu ruchu'))
    }
    const wiersz=el(blok,'div','','wiersz')
    const popraw=(operacja,dane={})=>zmien('koryguj',{wersja,id:w.id,dostawca:w.dostawca,operacja,...dane},beta?'Zaktualizowano dziennik.':'Zaktualizowano raport i ocenę odznak próbnych.')
    if(stan.aktywny){
      const metry=el(el(wiersz,'label','Dystans (m)'),'input')
      metry.type='number'
      metry.required=true
      metry.min='1'
      metry.max='10000000'
      metry.value=stan.metry
      przycisk(wiersz,'Zapisz korektę',()=>{
        if(!metry.reportValidity())return 'Podaj dystans w pełnych metrach.'
        if(metry.valueAsNumber===stan.metry)return 'Dystans bez zmian.'
        return popraw('dystans',{metry:metry.valueAsNumber})
      })
      const pola=el(blok,'div','','wiersz')
      const nazwa=el(el(pola,'label','Nazwa biegu'),'input')
      nazwa.maxLength=80
      nazwa.value=stan.nazwa
      const sekundy=(etykieta,wartosc,min)=>{
        const pole=el(el(pola,'label',etykieta),'input')
        pole.type='number'
        pole.min=String(min)
        pole.max=String(366*86400)
        pole.required=min===1
        pole.value=wartosc??''
        return pole
      }
      const czas=sekundy('Czas całkowity (s)',stan.czas,1)
      const ruch=sekundy('Czas ruchu (s, opcjonalnie)',stan.ruch,0)
      el(blok,'p','Przy udostępnianiu raportu trener widzi też historię nazw. Puste pole czasu ruchu oznacza brak pomiaru.')
      przycisk(blok,'Zapisz nazwę i czas',()=>{
        if(!czas.reportValidity()||!ruch.reportValidity())return 'Sprawdź liczbę sekund.'
        const opis={nazwa:nazwa.value.trim(),czas:czas.valueAsNumber,ruch:ruch.value===''?null:ruch.valueAsNumber}
        if(opis.ruch>opis.czas)return 'Czas ruchu przekracza czas całkowity.'
        if(Object.keys(opis).every(k=>stan[k]===opis[k]))return 'Nazwa i czas bez zmian.'
        return popraw('opis',{opis})
      })
    }
    const przywroc=async osobny=>{
      try{return await popraw('przywroc',osobny?{osobny}:{})}catch(e){
        if(!e.kolizje)throw e
        const {zapytajOPodobne}=await import('/widok-fit.mjs')
        zapytajOPodobne(blok.querySelector('.podobne')??el(blok,'div','','podobne'),e.kolizje,{el,przycisk},()=>przywroc(true))
      }
    }
    przycisk(wiersz,stan.aktywny?'Wycofaj z raportu':'Przywróć do raportu',()=>stan.aktywny?popraw('wycofaj'):przywroc(false))
  }
  if(prawdziwy&&biegi.length>od+na){
    const dalej=przycisk(d,'Pokaż wcześniejsze biegi · '+(biegi.length-od-na),()=>{
      dalej.remove()
      edytujImport(d,{historia,wersja},od+na)
    })
  }
}
async function importy(miejsce=root){
  const wynik=await api('porownaj')
  const {raport,para,wersja,trwale}=wynik
  const d=el(miejsce,'section','','importy')
  el(d,'h2',beta?'Twój dziennik biegów':'Porównanie importów')
  if(!lokalny&&!para&&document.documentElement.hasAttribute('data-heritage')&&wynik.historia.every(w=>w.wersje[0].dostawca))(await import('/wpis-biegu.mjs')).wpisReczny(d,wersja,{el,przycisk,api,odswiez:pokaz,
    poZapisie:()=>beta&&root.dataset.rola==='zawodnik'?root.querySelector('.importy'):null,
    idz:(typ,cel,opcja)=>sekcja(typ,cel,null,false,opcja?.pytanie)
  })
  if(wynik.historia.some(x=>x.wersje[0].dostawca)){
    if(wynik.historia.every(x=>x.wersje[0].dostawca)){
      podsumowanieBiegu(d,wynik)
      edytujImport(d,wynik)
      return
    }
  }
  if(beta){
    el(d,'p',domowe?'Nie masz jeszcze biegów w dzienniku. Dodaj bieg ręcznie powyżej albo wczytaj plik z zegarka w „Dzienniku treningów”.':'Nie masz jeszcze biegów w dzienniku. Zegarek połączysz w Moim koncie, a pojedynczy bieg dodasz ręcznie powyżej.')
    return
  }
  el(d,'p','Osobna próba z 1 stycznia 2026. Lokalne odznaki próbne nie wpływają na profil sportowy ani akcje.')
  el(d,'p',trwale?'Decyzja zostanie na tym komputerze po restarcie serwera.':'Decyzja wygaśnie po restarcie serwera.')
  if(!wersja){
    przycisk(d,'Wczytaj dwie próbki',()=>zmien('importuj',{},'Sprawdź, czy to ten sam wysiłek.'))
    return
  }
  el(d,'strong','Suma próby · '+km(raport.metry)+' · wpisy: '+raport.liczba)
  if(!para){
    el(d,'p','Wszystkie wpisy rozpatrzone.')
    podsumowanieBiegu(d,wynik)
    edytujImport(d,wynik)
    przycisk(d,'Sprawdź odznaki próbne',async()=>{
      const wynik=await api('medale',{wersja})
      await sekcja('Odznaki')
      return 'Nowe odznaki próbne · '+wynik.nowe.length
    })
    przycisk(d,'Cofnij decyzję',()=>zmien('rozstrzygnij',{wersja,decyzja:'cofnij'},'Porównaj wpisy ponownie.'))
    return
  }
  el(d,'p','Czas aktywności się pokrywa. Wpis z zegarka czeka poza sumą.')
  for(const w of [...para.podobne,para.wpis]){
    const r=el(d,'div','','linia')
    const godzina=new Date(w.utc).toLocaleTimeString('pl-PL',{timeZone:w.strefa})
    el(r,'b',w.dostawca==='telefon'?'Telefon':'Zegarek')
    el(r,'span',godzina+' · '+czas(w.czas))
    el(r,'span','Z importu · '+km(w.metry))
    if(w.stan.metry!==w.metry)el(r,'strong','Po korekcie · '+km(w.stan.metry))
    if(w.stan.nazwa)el(r,'span',w.stan.nazwa)
    if(w.stan.czas!==w.czas||w.stan.ruch!==w.ruch)el(r,'span','Po korekcie czasu · '+czas(w.stan.czas)+' łącznie · '+(w.stan.ruch>0?czas(w.stan.ruch)+' ruchu':'brak czasu ruchu'))
    if(!w.stan.aktywny)el(r,'strong','Wycofano z raportu. Dystans nie będzie doliczony.')

  }
  const r=el(d,'div','','wiersz')
  przycisk(r,'To ten sam trening',()=>zmien('rozstrzygnij',{wersja,decyzja:'duplikat'},'Zachowano jeden trening.'),'glowny')
  przycisk(r,'To dwa treningi',async()=>await pytanie(para.wpis.stan.aktywny?'Doliczyć drugi wpis mimo nakładania się czasu?':'Zachować drugi wpis jako osobny, nadal wycofany z raportu?')?zmien('rozstrzygnij',{wersja,decyzja:'osobny'},para.wpis.stan.aktywny?'Doliczono drugi wpis w próbie.':'Zachowano osobny wpis poza raportem.'):null)
}
function dostepTrenera(a,miejsce){
    // Bez trenera nie ma komu cofnąć ani przywrócić dostępu.
    if(a.maTrenera!==false){
      const d=el(miejsce,'section','','sig-dostep')
      if(beta){
        el(d,'h2','Dostęp trenera')
        el(d,'p',a.zgoda?'Trener widzi Twój plan, treningi i raporty. Tętno, odczucia, żywienie i wizyty udostępniasz osobno, w zakładce Zgody w Moim koncie.':'Trener widzi tylko to, na co pozwolisz. Ten przycisk udostępnia mu plan, treningi i raporty. Tętno, odczucia, żywienie i wizyty udostępnisz osobno, w zakładce Zgody w Moim koncie.','sub')
      }
      przycisk(d,a.zgoda?'Cofnij dostęp trenerowi':beta?'Daj dostęp trenerowi':'Przywróć dostęp trenerowi',()=>zmien('zgoda',{tak:!a.zgoda},beta?'Zaktualizowano zgodę.':'Zaktualizowano zgodę testową.'))
    }
}
async function pokaz(widokStartowy){
  if(root.pf&&!schowek){
    const ten=await tenSamDostep(true)
    if(ten===null&&wlasnyWidok())return OSTATNI
    if(ten){
      const stary=otwarty,wynik=await root.pf.dom(widokStartowy)
      if(otwarty===stary)zamknijModul()
      tutaj=pokaz
      return wynik
    }
  }
  // Najpierw odpowiedź serwera, potem nowy ekran. Bez niej człowiek zostaje przy tym, co widzi.
  const wstep=!lokalny&&sesja&&!schowek&&!ukryty&&root.childNodes.length&&pasek.childNodes.length?await api('kontekst'):null
  // Ta sama osoba z tym samym dostępem tylko odświeża swój ekran. Nasłuch dostępu działa dalej, a nieudany odczyt da się cofnąć do poprzedniego widoku.
  const odswieza=wstep&&wstep.rewizja===rewizja&&wstep.rola===root.dataset.rola&&wstep.rola!=='zawodnik'&&nasluch&&!nasluch.signal.aborted
  if(odswieza){
    zamknijModul()
    delete root.dataset.ekran
    root.replaceChildren()
    pasek.replaceChildren()
  }else wyczysc()
  tutaj=pokaz
  if(lokalny){
    const {telefon}=await import('./telefon.mjs')
    return telefon({root,el,przycisk,lista,api,pokaz,pokazModul,tydzien})
  }
  const k=wstep??await api('kontekst')
  // Jeden komputer, dwie osoby: nagłówek zawsze mówi, czyj dziennik jest otwarty.
  if(domowe&&k.nazwa){const z=document.querySelector('header>span');if(z)z.textContent=(z.textContent.startsWith('Demonstracja')?'Demonstracja · ':'')+k.nazwa+(k.rola==='trener'?' · trener':'')}
  rewizja=k.rewizja
  potwierdzony=Date.now()
  void szkic?.wejscie(k)
  // Alarm, którego serwer nie utrwalił, wraca z urządzenia, zanim pojawi się jakikolwiek plan.
  if(k.rola==='zawodnik'&&k.konto)await oddajOchrone(k.konto,api)
  // Po przeładowaniu i na stronie konta zostaje rola wybrana tutaj, a nie ta, z którą osoba weszła.
  try{for(const [m,n] of [[sessionStorage,'one-rola'],[localStorage,'one-rola-telefon']])if(m.getItem(n))m.setItem(n,JSON.stringify({org:k.org,rola:k.rola}))}catch{}
  if(!odswieza){
    nasluch=new AbortController()
    void obserwuj(nasluch.signal)
  }
  if(k.marka)document.documentElement.style.setProperty('--marka',k.marka.kolor)
  const rola=lista(pasek,'Kontekst',k.role.map((x,i)=>[i,x.nazwa+' / '+role[x.rola]]),k.role.findIndex(x=>x.rola===k.rola&&x.org===k.org))
  rola.onchange=()=>wykonaj(async()=>{
    wyczysc()
    delete api.gablota
    sesja=await api('zmien',k.role[rola.value])
    if(k.org!==k.role[rola.value].org){wybrany=null;wyzerujTrenera()}
    await pokaz()
  })
  przycisk(pasek,'Zmień konto',wejscie)

  const t=k.rola
  root.dataset.rola=t
  const oznaczenie=document.querySelector('header>span')
  if(oznaczenie?.textContent==='Laboratorium')oznaczenie.textContent='Dane przykładowe'
  if(k.studio)root.dataset.studio=''
  else delete root.dataset.studio
  // Naklejka przy maszynie prowadzi prosto do niej. Adres znika od razu, więc powrót działa zwyczajnie.
  if(maStudioOs&&t!=='operator'&&/^#usterka-[a-z0-9-]{1,64}$/.test(location.hash))return studioOs()
  przygotujOchrone()
  const start=await import('./widok-startu.mjs')
  const pelny=document.documentElement.hasAttribute('data-heritage')
  const director=document.documentElement.matches('[data-director],[data-dom],[data-soul][data-identity]')
  function wejscieAreny(){
    if(maArene&&['zawodnik','trener','wlasciciel','pracownik'].includes(t))przycisk(pasek,'Arena',()=>tablicaAreny(k))
  }
  if(pelny&&t==='zawodnik'){
    // Alpha ma jedno wejście. Poza Alpha respektuj zapisany wybór użytkownika.
    const teczka=document.documentElement.hasAttribute('data-teczka')
    const uklad=director||!teczka?null:(await api('teczka',{rodzaj:'uklad'})).wpisy[0]
    let lokalnyDzien=false
    if(!director&&!teczka)try{lokalnyDzien=sessionStorage.getItem('one-uklad')==='dzien'}catch{}
    if(director||lokalnyDzien||uklad?.widok==='dzien'){
      startAreny=null
      wejscieAreny()
      if(!director)przycisk(pasek,'Układ tygodnia',async()=>{
        if(!teczka){
          try{sessionStorage.setItem('one-uklad','tydzien')}catch{return 'Nie udało się zmienić układu karty.'}
          return pokaz()
        }
        const {wersja,kolejnosc,ukryte}=uklad
        await api('zapiszTeczke',{rodzaj:'uklad',id:'dzien',wersja,dane:{kolejnosc,ukryte,widok:'tydzien'}})
        wyczysc()
        await pokaz()
      })
      const signal=nasluch.signal
      const {start:otworz}=await import('./pierwsze.mjs')
      if(signal.aborted)return
      await otworz({root,nav:skroty,pokaz,api,wykonaj,przycisk,lista,sekcja,signal,k,beta,
        doJa:widokStartowy==='Ja',celZawodnika,dostepTrenera,odprawa:start.odprawa,
        powrotZWorld:p=>{if(zWorld){start.wynikZWorld(p,zWorld,{przycisk,otworz:sekcja,doWorld});zWorld=null}},
        doWorld,generatorPlanu,studio:maStudioOs?studioOs:null,
        narzedzia:async(a,miejsce)=>{
          await Promise.all([powtorzenia(miejsce.closest('.pf-view')),historiaWorld(miejsce.parentElement)])
          przycisk(miejsce,'Importy i porównania',()=>root.pf.montuj('Importy',async ekran=>{
            el(ekran,'h1','Importy i porównania')
            await importy(ekran)
          }))
          if((await api('heritage',{typ:'uprawnienia'})).moderacja)przycisk(miejsce,'Moderacja',()=>sekcja('Moderacja'))
          const [stan,d]=await Promise.all([api('seria'),api('dzien')])
          for(const [i,t] of a.plan.entries())if(t==='Mobilność'&&!d.tydzien.biegowy[i]?.some(w=>w.typ==='Dzień wolny'))
            przycisk(miejsce,'Mobilność · '+['Pon','Wt','Śr','Czw','Pt','Sob','Ndz'][i]+' · '+stan.serie[i]+'/16',()=>pokazModul(t,a,stan,i))
        }})
      if(beta&&!signal.aborted)void import('/bez-internetu.mjs').then(m=>m.odswiezPlan(k,api)).catch(()=>{})
      return
    }
  }
  el(root,'small',k.nazwa+'   /   '+role[k.rola])
  if(pelny)start.nawigacja(skroty,t,{wykonaj,otworz:sekcja,pokaz,root})
  if(pelny&&skroty.hidden)przycisk(pasek,'Pulpit',pokaz).dataset.pulpit=''
  startAreny=null
  wejscieAreny()
  el(root,'h1',t==='trener'?'Planowanie':t==='operator'?'Organizacje':t==='zawodnik'?'Mój tydzień':t==='klub'?'Wydarzenia':k.marka.powitanie)
  if(t==='wlasciciel'&&document.documentElement.hasAttribute('data-ulice')){
    przycisk(pasek,'Zarządzaj ulicami',async()=>{
      root.replaceChildren()
      przycisk(root,'Wróć do klubu',pokaz)
      const {bulwar}=await import('./miasto/bulwar.mjs')
      await bulwar(root,api)
    })
  }
  if(t==='trener'){
    await trener(k)
    await wejscieModeracji()
    // Odświeżenie strony wraca tam, gdzie trener pracował: ten sam ekran, zawodnik, tydzień, filtr i strona listy. Raz na wczytanie.
    if(beta&&!lokalny&&!miejsceSprawdzone){
      miejsceSprawdzone=true
      const m=await import('./miejsce-trenera.mjs'),nr=generacja,punkt=await m.pilnujMiejsca(root,k)
      if(punkt&&nr===generacja)try{
        if(punkt.typ==='Planowanie'){
          if(punkt.cel!==wskazany){
            wskazany=punkt.cel
            strona=punkt.zespol?.strona??0
            ukladOsob=punkt.zespol?.uklad??null
            await pokaz()
          }
        }else await sekcja(punkt.typ,punkt.cel,punkt.od,false,null,null,{skad:punkt.skad??undefined,powrot:{zespol:punkt.zespol}})
        requestAnimationFrame(()=>scrollTo(0,punkt.y))
      }catch(e){
        // Zawodnik mógł w tym czasie cofnąć zgodę. Zostaje pulpit, bez błędu o czymś, o co trener teraz nie prosił.
        if(!['403','404'].includes(e.message))throw e
        return pokaz()
      }finally{punkt?.gotowe()}
      else punkt?.gotowe()
    }
  }
  else if(t==='operator')await operator()
  else if(t==='zawodnik'){
    const a=await api('wlasne',{tydzien:true})
    if(pelny){
      const centrum=el(root,'div','','sig-centrum')
      const wizyta=zWorld
      zWorld=null
      await start.centrumDnia(centrum,{api,przycisk,otworz:sekcja,a,doWorld,zWorld:wizyta,studio:a.studio&&maStudioOs?studioOs:null,async wpisz(j){
        const f=await import('/wpis-biegu.mjs')
        if(j.metry&&f.zPlanu(root.querySelector('.importy>.reczny'),j))return
        await sekcja('Dziennik treningów')
        f.zPlanu(root.querySelector('[data-wpis='+(j.metry?'bieg':'inny')+']'),j)
      },ustalCel(){
        const d=root.querySelector('.cel-tygodnia')
        if(!d)return
        d.open=true
        d.scrollIntoView({block:'center'})
        d.querySelector('input').focus({preventScroll:true})
      }})
    }
    karta(a)
    celZawodnika(a)
    const datowane=!lokalny&&document.documentElement.hasAttribute('data-heritage')?(await api('dzien')).tydzien.biegowy:null
    tydzien(a,['Pon','Wt','Śr','Czw','Pt','Sob','Ndz'],null,null,datowane)
    await sciezki(a,datowane)
    await wejscieModeracji()
    await importy()
    const lab=root.querySelector(':scope>.laboratorium')
    if(lab)root.append(lab)
    dostepTrenera(a,root)
    // Kto trzyma plan na tym urządzeniu, dostaje świeży przy każdym otwarciu tygodnia. Ekran na to nie czeka.
    if(beta)void import('/bez-internetu.mjs').then(m=>m.odswiezPlan(k,api)).catch(()=>{})
  }else if(t==='klub'){
    const wydarzenia=await api('wydarzenia')
    if(!wydarzenia.length)el(root,'p','Nie ma jeszcze wydarzeń.','sub')
    for(const e of wydarzenia)el(root,'p',e)
  }
  else await studio(k)
  if(document.documentElement.dataset.soul&&['zawodnik','wlasciciel','trener'].includes(t)){
    const {wejscie}=await import('./miasto/soul.mjs')
    await wejscie({root,k,t,api,wykonaj,pokaz,sekcja,studioOs,lista,przycisk})
  }
  if(beta&&!domowe&&['trener','zawodnik'].includes(t))el(root,'a','Co działa w Becie, a czego jeszcze nie ma','centrum-link').href='/ograniczenia'
  if(pelny&&t==='zawodnik'){
    const pref=root.querySelector('.sig-centrum')?.preferencja
    let prosto=false
    if(!pref&&!director)try{prosto=sessionStorage.getItem('one-uklad')==='dzien'}catch{}
    przycisk(pasek,prosto?'Układ tygodnia':'Układ dnia',async()=>{
      const widok=prosto?'tydzien':'dzien'
      if(pref){
        try{await pref.zapisz(widok)}
        catch(e){
          if(e.message!=='409')throw e
          await pokaz()
          return 'Układ zmienił się w innym oknie. Sprawdź bieżący wybór.'
        }
      }else if(director)return 'Nie udało się odczytać ustawień. Odśwież stronę i spróbuj ponownie.'
      else try{sessionStorage.setItem('one-uklad',widok)}
      catch{return 'Przeglądarka nie pozwala zapisać ustawienia w tej karcie.'}
      await pokaz()
      return pref?'Zapisano układ na Twoim koncie.':'Zmieniono układ w tej karcie.'
    })
  }
}
let nasluch
async function obserwuj(sygnal){
  const karta=crypto.randomUUID()
  while(!sygnal.aborted){
    const ta=sesja
    try{
      const odpowiedz=await fetch('/v1',{method:'POST',headers:{'Content-Type':'application/json'},
        signal:AbortSignal.any([sygnal,AbortSignal.timeout(30000)]),
        body:JSON.stringify({typ:'obserwuj',sesja,rewizja,karta})})
      if(odpowiedz.status===429){await new Promise(ok=>setTimeout(ok,3000));continue}
      if(odpowiedz.status===401&&await odnowCicho(ta))continue
      // Przerwa serwera, na przykład aktualizacja, nic nie mówi o dostępie. O zamknięciu widoku decyduje kontrola.
      // Tak samo jednorazowy błąd serwera: brany za odebrany dostęp usuwał otwarty formularz z wpisanym biegiem (odbiór 1.3.7, 29.12.2026).
      if(przerwa(odpowiedz.status)||odpowiedz.status===500){slucha=false;await new Promise(ok=>setTimeout(ok,1000));continue}
      slucha=odpowiedz.ok
      if(odpowiedz.ok&&await odpowiedz.json()===false)continue
      slucha=false
    }catch{
      if(sygnal.aborted)return
      slucha=false
      // Zerwane połączenie nic nie mówi o dostępie. Gdy sieć nie wraca, widok zamyka kontrola.
      await new Promise(ok=>setTimeout(ok,1000))
      continue
    }
    if(sygnal.aborted)return
    // Nie czekaj na zakończenie zapisu, gdy inna karta odwołała dostęp.
    zamknijModul()
    // Natychmiast zasłoń również widok, którego pobieranie jeszcze trwa.
    document.body.classList.add('ukryte')
    const odswiez=()=>{
      if(sygnal.aborted){
        if(!document.hidden)document.body.classList.remove('ukryte')
        return
      }
      if(blokada){setTimeout(odswiez,50);return}
      // Sygnał o zmianie dostępu wyprzedza odpowiedź 401. Pola zapisujemy, zanim widok zniknie, inaczej przepadało to, co wpisano przed chwilą.
      naUtrate()
      wyczysc()
      if(!document.hidden)document.body.classList.remove('ukryte')
      wykonaj(async()=>{
        await pokaz()
        return 'Zmieniono dostęp. Lista została odświeżona.'
      })
    }
    odswiez()
    return
  }
}
// Jedno zapytanie naraz. Nie przywracamy odpowiedzi starego kontekstu.
// Telefon gubi sieć na chwilę, więc widok zamyka dopiero drugie z rzędu pytanie bez odpowiedzi. Odmowa serwera zamyka go od razu.
// World i prowadzone ćwiczenia to własny ruch osoby, która właśnie go robi: nie ma tam dziennika ani niczyich danych. Zerwane połączenie nie zabiera
// biegu w połowie. Dostęp sprawdzamy przy pierwszej odpowiedzi serwera, a odmowa zamyka je tak samo jak każdy inny widok.
let trwaKontrola=false,bezOdpowiedzi=0
// Bez łączności zawodnik na prywatnym urządzeniu dalej widzi swój ostatni odczyt i otwarty formularz, najwyżej pięć minut od ostatniego potwierdzenia
// dostępu. Wcześniej tunel albo zajęty komputer zabierał cały ekran po dwunastu sekundach. Trener i recepcja widzą cudze dane, więc ich widok, tak samo
// jak widok na urządzeniu wspólnym, zamyka się po dwóch pytaniach bez odpowiedzi. Odwołany dostęp zamyka każdy widok od razu.
const CIERPLIWOSC=300000,OSTATNI='Brak połączenia. Widzisz ostatni odczyt. Zapis poczeka, aż wróci sieć.'
// Zapis zaczyna się od odczytu wersji. Gdy padł już on, nic nie wyszło z urządzenia i formularz zostaje na miejscu, bez karty „zapis niepotwierdzony”.
const NIEWYSLANE='Brak odpowiedzi serwera. Nic nie zostało wysłane, a formularz czeka tutaj. Zapisz jeszcze raz za chwilę.'
let potwierdzony=0,slucha=false
// Tryb zawodów: serwer jest wyłączony na godziny, a osoba ogląda plik z własnego telefonu. Wtedy tyle samo czasu, co na niezapisany formularz.
const wCierpliwosci=()=>Date.now()-potwierdzony<(root.querySelector('[data-lokalnie=gotowe]')?43200000:CIERPLIWOSC)&&Date.now()>=potwierdzony
const wlasnyWidok=()=>beta&&root.dataset.rola==='zawodnik'&&!wspolneUrzadzenie()&&wCierpliwosci()
// Strona osobistej Alfy nie przeładowuje się sama, bo przeładowanie wgrałoby nowe wydanie bez pytania. Zamknięty widok otwiera się więc w miejscu.
let powrotSieci=null
function czekajNaPowrot(){
  clearInterval(powrotSieci)
  const nr=generacja
  let pytam=false
  powrotSieci=setInterval(async()=>{
    if(nr!==generacja||!sesja)return clearInterval(powrotSieci)
    if(pytam||document.hidden||blokada||root.querySelector('[data-bez-sieci] details[open]'))return
    pytam=true
    try{await api('kontekst')}
    catch(e){
      if(brakSieci(e)||przerwa(e.message))return
      clearInterval(powrotSieci)
      if(e.message==='401')dispatchEvent(new Event('one-wygasla'))
      return
    }finally{pytam=false}
    if(nr!==generacja||blokada)return
    clearInterval(powrotSieci)
    wykonaj(async()=>{await pokaz();return 'Połączenie wróciło.'})
  },4000)
}
// Bez sieci widok jest zamknięty, ale własny bieg da się wpisać: kopia jest zaszyfrowana kluczem pobranym zaraz po wejściu (szkic.mjs).
// Bez klucza i na urządzeniu wspólnym formularza nie dajemy, bo obiecywałby coś, czego nie dotrzymamy.
let ochrona=null
const przygotujOchrone=()=>{
  if(!beta||lokalny||root.dataset.rola!=='zawodnik')return
  ochrona??=Promise.all([import('/szkic.mjs'),import('/wpis-biegu.mjs')]).catch(()=>{ochrona=null})
  void ochrona.then(m=>m?.[0].przygotujOchrone(api))
}
async function biegBezSieci(rola){
  const m=rola==='zawodnik'&&beta?await ochrona:null,nr=generacja
  if(!m?.[0].maOchrone(api)||!sesja||nr!==generacja)return false
  const d=el(root,'section','','importy')
  d.dataset.bezSieci=''
  el(d,'h2','Wpisz bieg bez sieci')
  el(d,'p','Bieg zostanie zaszyfrowany na tym urządzeniu. Gdy wróci połączenie, dokończysz zapis tutaj albo na ekranie Dzisiaj.')
  m[1].wpisReczny(d,async()=>(await api('porownaj')).wersja,{el,przycisk,lista,api,odswiez:pokaz,idz:pokaz})
  return true
}
const BEZ_SIECI=Object.freeze({World:'Nie ma połączenia. Gra biegnie dalej.','Mobilność':'Nie ma połączenia. Ćwicz dalej, wróci samo.'})
const wRuchu=()=>otwarty&&!otwarty.signal.aborted?BEZ_SIECI[root.dataset.ekran]:undefined
const brakSieci=e=>['TypeError','TimeoutError'].includes(e.name),przerwa=kod=>[502,503,504].includes(Number(kod))
// Błąd, który nic nie mówi o dostępie ani o danych: brak odpowiedzi, przerwa albo jednorazowy błąd serwera.
const chwilowyBlad=e=>brakSieci(e)||przerwa(e.message)||e.message==='500'
async function kontrola(){
  if(!sesja || blokada || trwaKontrola || document.hidden || !pasek.children.length)return
  // Zmianę dostępu serwer zgłasza sam, w otwartym nasłuchu. Dopóki on działa, pytanie co dwie sekundy o własny widok tylko zużywa baterię i zajmuje
  // komputer. Przy cudzych danych kontrola zostaje tak częsta, jak była.
  if(slucha&&wlasnyWidok()&&!bezOdpowiedzi&&Date.now()-potwierdzony<15000&&Date.now()>=potwierdzony)return
  const nr=generacja
  trwaKontrola=true
  try{
    const k=await api('kontekst')
    bezOdpowiedzi=0
    potwierdzony=Date.now()
    if([OSTATNI,NIEWYSLANE].includes(stan.textContent)||Object.values(BEZ_SIECI).includes(stan.textContent))stan.textContent=''
    if(ukryty&&!blokada&&k.rewizja===rewizja)odslon()
    if(nr===generacja && !blokada && (k.rewizja!==rewizja||ukryty)){
      await wykonaj(async()=>{
        await pokaz()
        return 'Zmieniono dostęp. Lista została odświeżona.'
      })
    }
  }catch(e){
    const cisza=chwilowyBlad(e)
    if(cisza&&++bezOdpowiedzi<2)return
    if(cisza&&wRuchu()){stan.textContent=wRuchu();return}
    if(cisza&&ukryty&&wCierpliwosci())return
    if(cisza&&nr===generacja&&!blokada&&wlasnyWidok()){stan.textContent=OSTATNI;return}
    if(nr===generacja && !blokada){
      bezOdpowiedzi=0
      if(cisza&&(ukryjSzkic()||schowajWidok()))return
      const rolaPrzed=root.dataset.rola,pozegnaj=e.message==='401'?(zapisWCzynnosci=zapisanoWCzynnosci=false,pozegnanie()):null
      wyczysc()
      // Serwer nie zna już tej sesji. „Zaloguj się” ma wtedy wpuścić z powrotem, a nie wylogować: wylogowanie kasuje szkic i zapamiętane konto.
      if(e.message==='401')sesja=null
      stan.textContent=pozegnaj&&szkic.jest()?pozegnaj:'Nie można potwierdzić dostępu. Widok został zamknięty.'
      przycisk(root,'Sprawdź dostęp',()=>sesja?pokaz():wejscie())
      if((brakSieci(e)||przerwa(e.message))&&await biegBezSieci(rolaPrzed)){
        // Formularz bez sieci nie wstrzymuje powrotu. Otwarty, z wpisywanym biegiem, pilnuje się sam (convergence/pwa.mjs).
        dispatchEvent(new Event('one-przerwa'))
        if(mobilneAPI)czekajNaPowrot()
        return
      }
      przycisk(root,beta?'Zaloguj się':'Wybierz konto',wejscie)
      // Widok jest już pusty, więc gdy serwer wróci, strona może otworzyć się sama (convergence/pwa.mjs).
      if(brakSieci(e)||przerwa(e.message)){
        dispatchEvent(new Event('one-przerwa'))
        if(mobilneAPI)czekajNaPowrot()
      }
      // Serwer nie zna już tej sesji, na przykład po nowym starcie. Zapamiętane logowanie wraca samo, tak jak po czynności, która tego nie wiedziała.
      else if(e.message==='401')dispatchEvent(new Event('one-wygasla'))
    }
  }finally{trwaKontrola=false}
}
if(!lokalny)setInterval(kontrola,2000)
globalThis.addEventListener?.('offline',()=>{slucha=false;void kontrola()})
// Telefon zasłania stronę także na czas wyboru pliku i aparatu. Otwarta sekcja wraca w całości, gdy serwer potwierdzi, że dostęp
// się nie zmienił. Po każdej innej odpowiedzi widok zaczyna się od nowa.
async function tenSamDostep(rozroznijSiec=false){
  const nr=generacja
  for(let i=0;i<3&&!document.hidden&&nr===generacja;i++){
    try{
      const ten=(await api('kontekst')).rewizja===rewizja&&nr===generacja
      if(ten)potwierdzony=Date.now()
      return ten
    }
    catch(e){
      if(!chwilowyBlad(e))return false
      await new Promise(ok=>setTimeout(ok,700))
    }
  }
  return rozroznijSiec&&nr===generacja&&!document.hidden?null:false
}
// Telefon zasłania ekran od razu, bo system robi wtedy zdjęcie aplikacji do listy okien. Windows potrafi zgłosić „okno zasłonięte”, gdy człowiek
// cały czas na nie patrzy (pasek innego programu, nakładka), i całe One robiło się czarne. Na komputerze zasłona czeka dziesięć sekund,
// a odwołany dostęp i tak zamyka widok od razu: pilnują go obserwuj() i kontrola().
const ZASLONA=10000,komputer=()=>matchMedia('(pointer: fine)').matches
let zaslona=null,zaslonietaOd=0
let wznowienie=0
document.addEventListener('visibilitychange',()=>{
  const numer=++wznowienie
  clearTimeout(zaslona)
  if(document.hidden){
    zaslonietaOd=Date.now()
    if(!komputer())document.body.classList.add('ukryte')
    else zaslona=setTimeout(()=>document.hidden&&document.body.classList.add('ukryte'),ZASLONA)
  }
  if(!document.hidden){
    // Zamrożona karta mogła nie doczekać swojego zegara. Po dłuższej nieobecności treść wraca dopiero z potwierdzeniem serwera.
    if(Date.now()-zaslonietaOd>=ZASLONA)document.body.classList.add('ukryte')
    const wznow=async()=>{
      if(numer!==wznowienie)return
      if(blokada){setTimeout(wznow,100);return}
      if(document.hidden)return
      if(schowek||ukryty){document.body.classList.remove('ukryte');return}
      // Alpha i otwarte widoki współdzielą jeden warunek wznowienia.
      const aktywny=root.pf?.signal??otwarty?.signal??nasluch?.signal
      if(sesja&&aktywny&&!aktywny.aborted){
        const bezZmian=await tenSamDostep(true)
        if(document.hidden||numer!==wznowienie)return
        if(blokada){setTimeout(wznow,100);return}
        const ostatni=bezZmian===null&&wlasnyWidok()
        if(bezZmian===true||schowek||ostatni||(bezZmian===null&&(ukryjSzkic()||schowajWidok()))){
          document.body.classList.remove('ukryte')
          if(ostatni)stan.textContent=OSTATNI
          // Dopiero teraz serwer potwierdził dostęp, więc otwarty ekran może bezpiecznie doczytać świeży stan.
          if(bezZmian===true)document.dispatchEvent(new Event('one:powrot'))
          return
        }
      }
      wyczysc()
      stan.textContent=''
      document.body.classList.remove('ukryte')
      wykonaj(()=>sesja?pokaz():wejscie())
    }
    void wznow()
  }
})
window.addEventListener('pagehide',()=>{sesja=null;wyczysc()})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
wykonaj(wejscie)

async function generatorPlanu(start={}){
  const {widokGeneratora}=await import('./widok-samodzielny.mjs')
  const rysuj=async ekran=>{
    const skad=root.dataset.ekran
    if(root.pf){
      const dzien=root.querySelector('[data-dzien]:not([hidden])')?.dataset.dzien
      if(skad==='Ja')przycisk(ekran,'Wróć do profilu',()=>pokaz('Ja'))
      else if(skad==='Starty')przycisk(ekran,'Wróć do startów',()=>sekcja('Starty'))
      else przycisk(ekran,'Wróć do planu',()=>sekcja('Plan i wykonanie',null,dzien))
    }else przycisk(ekran,'Wróć do tygodnia',pokaz)
    await widokGeneratora({root:ekran,el,przycisk,lista,api},{start,beta,prosbaOZgode,naPlan:od=>sekcja('Plan i wykonanie',null,od)})
  }
  if(root.pf)return root.pf.montuj('Generator planu',rysuj)
  root.replaceChildren()
  root.dataset.ekran='Generator planu'
  await rysuj(root)
}

function tablicaAreny(k){
  zamknijModul()
  root.replaceChildren()
  root.dataset.ekran='Arena'
  el(root,'h1','Arena · 800 m')
  el(root,'p','Wirtualny trening grupowy · Polska · bieg lub rower · odczyty nieweryfikowane. Jedna próba od wspólnego startu. Udostępniasz numer, metry i czas studiom w pokoju. Bez zapisu sportowego.')
  const zaklada=['trener','wlasciciel'].includes(k.rola)
  el(root,'p',zaklada?'Utwórz pokój i podaj jego kod biegaczom. Drugie studio dołącza tym samym kodem.':'Kod pokoju poda Ci trener albo studio.','sub')
  const kod=el(el(root,'label','Kod pokoju'),'input')
  kod.maxLength=20
  const menu=el(root,'div','','wiersz'),tab=el(root,'section')
  tab.className='arena3'
  const RODZAJE=[['bieg','Bieg'],['rower','Jazda grupowa'],['sztafeta','Sztafeta studiów'],['klub','Trening klubowy']]
  const format=zaklada?lista(menu,'Rodzaj pokoju',RODZAJE):null
  const sensor=globalThis.BM_STUDIO?.obserwuj&&k.rola==='zawodnik'?lista(menu,'Pomiar',[['sym','Symulacja'],['studio','Stanowisko · odczyt']]):null
  const moja=sesja
  let runda=0
  async function pokazStan(op,n=++runda,nr){
    const r=await api('arena',{op,nr,sensor:sensor?.value==='studio',format:format?.value,kod:kod.value.trim(),zgoda:op==='startuje'})
    if(!tab.isConnected||sesja!==moja||n!==runda)return
    tab.replaceChildren()
    if(!r.kod){startAreny=null;return pokaz()}
    kod.value=r.kod
    el(tab,'h2',r.za===null?'Zapisy otwarte':r.za?'Start za '+Math.ceil(r.za/1000)+' s':'Na trasie')
    el(tab,'p',(new Map(RODZAJE).get(r.format)??'Bieg')+' · rekreacyjnie · zaproś znajomych, udostępniając kod prywatnie')
    if(r.rozgrzewka)el(tab,'strong','Wspólna rozgrzewka · bez naliczania')
    if(r.host){
      if(r.za===null&&!r.rozgrzewka)przycisk(tab,'Rozgrzewka',()=>pokazStan('rozgrzewka'))
      if(r.za===null)przycisk(tab,'Start za 5 sekund',()=>pokazStan('start'))
      przycisk(tab,'Zamknij pokój',()=>pokazStan('zamknij'))
    }
    if(r.moj){
      przycisk(tab,'Wycofaj udział',()=>pokazStan('wyjdz'))
      przycisk(tab,'Dopinguj',()=>pokazStan('doping'))
      if(r.czeka)el(tab,'p','Poczekaj na przekazanie pałeczki')
      if(!r.czeka&&r.za!==null&&r.metry<800){
        const {laboratorium}=await import('./laboratorium.mjs')
        if(!tab.isConnected||sesja!==moja||n!==runda)return
        const wejscie=(rodzic,nazwa,akcja)=>przycisk(rodzic,'Do '+nazwa,akcja)
        laboratorium(tab,{el,przycisk:wejscie},['World'],async nazwa=>{
          const a=await api('wlasne',{tydzien:true}),stan=await api('seria')
          if(!tab.isConnected||sesja!==moja)return
          startAreny={kod:r.kod,sesja:moja}
          await pokazModul(nazwa,a,stan)
        })
      }
    }
    for(const [i,m] of r.studia.entries())el(tab,'h3','Studio '+(i+1)+' · '+m+' m')
    for(const tor of r.tor){
      el(tab,'p','S'+tor.studio+' / Tor '+tor.nr+(tor.sensor?' · odczyt nieweryfikowany':' · symulacja')+(tor.nr===r.moj?' · Ty':'')+' · '+tor.m+' m'+(tor.brak?' · brak pomiaru':'')+(tor.doping?' · Brawo!':'')+(tor.czas?' · '+(tor.czas/1000).toFixed(1)+' s':''))
      if(r.host&&tor.brak)przycisk(tab,'Odłącz tor '+tor.nr,()=>pokazStan('awaria',++runda,tor.nr))
      const b=el(tab,'progress')
      b.max=800;b.value=tor.m;b.setAttribute('aria-label','Tor '+tor.nr)
    }
    async function odswiez(){
      if(n!==runda||!tab.isConnected||moja!==sesja)return
      try{await pokazStan('widok',n)}catch(e){
        if(n===runda&&moja===sesja&&tab.isConnected){
          if(e.message==='403'){
            startAreny=null
            return void el(Object.assign(tab,{textContent:''}),'p','Ten pokój jest już zamknięty. Poproś o nowy kod.')
          }
          tab.textContent='Brak potwierdzenia. Ponawiam odczyt…'
          setTimeout(odswiez,5000)
        }
      }
    }
    setTimeout(odswiez,2300)
  }
  const zKodem=op=>async()=>{
    if(!kod.value.trim())return 'Najpierw wpisz kod pokoju.'
    try{await pokazStan(op)}catch(e){
      if(!['403','404','409'].includes(e.message))throw e
      return 'Nie ma teraz takiego pokoju. Sprawdź kod.'
    }
  }
  if(zaklada){
    przycisk(menu,'Utwórz pokój',()=>pokazStan('otworz'))
    przycisk(menu,'Dołącz studio',zKodem('studio'))
  }
  if(k.rola==='zawodnik')przycisk(menu,'Zgadzam się i startuję',zKodem('startuje'))
  przycisk(menu,'Obserwuj',zKodem('widok'))
  przycisk(menu,'Wróć',pokaz)
}
