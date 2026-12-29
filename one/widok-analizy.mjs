import {podstawaPrognozy} from './widok-planu.mjs'
import {share} from './design3/share.mjs'
import {km,czas,dodaj,dzienPl,dzis,wierszeRaportu,planRaportu,porownanie,ile} from './widok-planu.mjs'
import {wykres,kafel,plytki,pasekPlanu,karta,KOLORY} from './signature.mjs'
import {czescWskaznikow} from './widok-nauki.mjs'

const NAZWY={'5 km':5000,'10 km':10000,'półmaraton':21097.5,'maraton':42195}
const znak=n=>(n>0?'+':'')+String(n).replace('.',',')
const l1=n=>String(n).replace('.',',')
const tempo=x=>{const s=Math.round(x);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')+' min/km'}
export const SYGNALY_FORMY={
  'szybki wzrost kilometrów':x=>'Kilometry rosną szybko · '+km(x.metry)+' w 7 dni, średnio '+km(x.srednia)+' w czterech poprzednich tygodniach',
  'nagła przerwa':x=>'Przerwa po regularnych treningach · ostatni wpis '+dzienPl(x.ostatni),
  'kilka ciężkich treningów':x=>'„Ciężko” przy '+ile(x.ile,'treningu','treningach','treningach')+' z '+x.ocen+' ocenionych w 14 dni',
  'zmęczenie wyraźnie nad formą':x=>'TSB '+znak(x.tsb)+' · poniżej progu '+x.prog,
  'mało zróżnicowany tydzień':x=>'Dni tego tygodnia mało się różnią obciążeniem · monotonia '+l1(x.monotonia)}
const OPISY={'przeciążenie':'zmęczenie dużo wyższe niż forma','obciążenie':'w trakcie budowania','neutralna':'równowaga','optimum':'wypoczęcie dobre na start','świeżość':'duże wypoczęcie, forma może spadać'}

function czescFormy(r,f,cel,{el,przycisk},otworz){
  el(r,'h2','Forma')
  if(f.stan==='policzona'){
    const p=plytki(r),d=f.dawniej.find(w=>w.dzien),zm=n=>d?znak(Math.round((f.dzis[n]-d[n])*10)/10)+' od '+dzienPl(d.dzien):''
    kafel(p,{nazwa:'Forma',wartosc:l1(f.dzis.ctl),jednostka:'CTL',opis:zm('ctl'),znak:'forma'})
    kafel(p,{nazwa:'Zmęczenie',wartosc:l1(f.dzis.atl),jednostka:'ATL',opis:zm('atl'),znak:'bieg'})
    kafel(p,{nazwa:'Świeżość',wartosc:znak(f.dzis.tsb),jednostka:'TSB',opis:OPISY[f.opis]??f.opis,znak:'zegar'})
    const g=el(r,'div','','sig-dwa'),x=f.seria.map(w=>w.dzien),wspolne={x,etykieta:dzienPl,krotko:dzienKrotko,wartosc:l1}
    if(x.length>1){
      wykres(g,{...wspolne,tytul:'Forma i zmęczenie',opis:'Forma rośnie powoli, zmęczenie reaguje w kilka dni.',serie:[{nazwa:'Forma (CTL)',kolor:KOLORY.forma,wartosci:f.seria.map(w=>w.ctl)},{nazwa:'Zmęczenie (ATL)',kolor:KOLORY.druga,wartosci:f.seria.map(w=>w.atl)}]})
      wykres(g,{...wspolne,wartosc:znak,osY:l1,tytul:'Świeżość (TSB)',opis:'Nad zerem przewaga wypoczęcia, pod zerem przewaga zmęczenia.',serie:[{nazwa:'TSB',rodzaj:'slupek',kolor:KOLORY.forma,kolorDla:v=>v<0?KOLORY.druga:KOLORY.forma,wartosci:f.seria.map(w=>w.tsb)}]})
    }
  }
  const b=el(r,'div','','zapis')
  b.dataset.forma=f.stan
  if(f.stan==='policzona'){
    el(b,'b','CTL '+l1(f.dzis.ctl)+' · ATL '+l1(f.dzis.atl)+' · TSB '+znak(f.dzis.tsb))
    el(b,'p',OPISY[f.opis]??f.opis)
    for(const w of f.dawniej)el(b,'p',dzienPl(w.dzien)+' · CTL '+l1(w.ctl)+' · ATL '+l1(w.atl)+' · TSB '+znak(w.tsb))
    el(b,'p','Monotonia 7 dni · '+l1(f.monotonia_7d)+' · napięcie tygodnia · '+f.strain_7d)
    if(f.starszeBraki)el(b,'p','Starsze treningi bez rodzaju lub czasu · '+f.starszeBraki+'. Nie weszły do obliczeń, więc CTL może być zaniżone.')
  }else{
    el(b,'b','Formy jeszcze nie liczymy')
    el(b,'p',{'brak wpisów':'W dzienniku nie ma treningów.',
      'cisza':'Ostatni wpis jest z dnia '+dzienPl(f.ostatni??dzis())+'. Nie wiemy, czy to odpoczynek, czy brak wpisów.',
      'za krótko':'Potrzeba 42 dni ciągłego dziennika. Obecny zaczyna się '+dzienPl(f.od??dzis())+', więc wynik może być od '+dzienPl(f.pelnaOd??dzis())+'.',
      'braki':'Brakuje danych z ostatnich 42 dni · '+f.brakow+'. Uzupełnij je, a wynik się pojawi.'}[f.stan])
  }
  if(f.braki.length){
    const d=el(b,'details')
    d.open=f.stan==='braki'
    el(d,'summary','Czego brakuje · '+f.brakow)
    for(const x of f.braki)el(d,'p',dzienPl(x.dzien)+' · '+({rodzaj:'trening bez rodzaju',czas:'trening bez czasu',plan:'trening z planu bez informacji, czy się odbył'})[x.co])
    if(f.brakow>f.braki.length)el(d,'p','i '+(f.brakow-f.braki.length)+' wcześniejszych')
    const w=el(d,'div','','wiersz')
    if(f.braki.some(x=>x.co!=='plan'))przycisk(w,'Otwórz dziennik',()=>otworz('Dziennik treningów',cel))
    if(f.braki.some(x=>x.co==='plan'))przycisk(w,'Otwórz plan',()=>otworz('Plan i wykonanie',cel))
  }
}
function metoda(r,wagi,cel,{el}){
  const d=el(r,'details')
  el(d,'summary','Jak to liczymy i czego to nie mówi')
  for(const t of ['Punkty obciążenia to minuty treningu razy waga rodzaju. Tętna, przewyższenia ani odczuć w nich nie ma.',
    'CTL to średnia ważona punktów z około 42 dni, ATL z około 7 dni, a TSB to różnica CTL i ATL.',
    'Dzień bez wpisu liczymy jako dzień bez treningu. Jeśli trening nie trafił do dziennika, wynik będzie błędny.',
    'Trening bez rodzaju lub czasu nie dostaje zera. Dopóki brakuje takich danych z ostatnich 42 dni, wyniku nie pokazujemy.',
    'Liczby służą do porównywania tej samej osoby w czasie. Nie porównuj nimi ludzi. Nie opisują zdrowia i nie przewidują urazu.',
    ...(cel?['Widzisz treningi z okresu swojej zgody, więc wynik zawodnika może być inny.']:[])])el(d,'p',t)
  el(d,'p','Wagi · '+Object.entries(wagi).map(([n,w])=>n+' '+l1(w)).join(' / '))
}
function czescProfilu(r,p,{el}){
  el(r,'h2','Profil biegowy')
  if(!p?.tygodni)return el(r,'p','Profil powstaje z pełnych tygodni dziennika. Potrzebny jest co najmniej jeden.')
  const b=el(r,'div','','zapis')
  b.dataset.profil=''
  el(b,'b',p.biegow?'Średnio '+km(p.metryTygodnia)+' biegu tygodniowo':'W tym okresie nie było biegów')
  el(b,'p',ile(p.tygodni,'pełny tydzień','pełne tygodnie','pełnych tygodni')+' · '+dzienPl(p.od)+' – '+dzienPl(p.do))
  el(b,'p','Biegi w tygodniu · '+l1(p.biegiTygodnia)+' · dni z treningiem w tygodniu · '+l1(p.dniTygodnia))
  if(p.najdluzszy)el(b,'p','Najdłuższy bieg · '+km(p.najdluzszy.metry)+' · '+dzienPl(p.najdluzszy.dzien))
  if(p.tempoSpokojne)el(b,'p','Tempo spokojnych biegów · '+tempo(p.tempoSpokojne.tempo)+' · '+(p.tempoSpokojne.podstawa==='ruch'?'w ruchu':'z postojami')+' · biegów '+p.tempoSpokojne.biegow)
  if(p.rodzaje.length)el(b,'p','Rodzaje biegów · '+p.rodzaje.map(x=>(x.rodzaj??'nieoznaczony')+' '+x.ile+(x.metry?' ('+km(x.metry)+')':'')).join(' / '))
  if(p.bezDystansu)el(b,'p','Biegi bez dystansu · '+p.bezDystansu+'. Nie ma ich w kilometrach.')
}
function czescRekordow(r,x,cel,{el,przycisk,lista,api},odswiez){
  el(r,'h2','Rekordy i przewidywane czasy')
  const b=el(r,'div','','zapis')
  b.dataset.rekordy=''
  for(const w of x.rekordy){
    const l=el(b,'div','','linia'),[pierwszy,...reszta]=w.wyniki,p=x.prognozy.find(z=>z.dystans===w.dystans)
    l.dataset.dystans=w.dystans
    el(l,'b',w.dystans+' · '+(pierwszy?czas(pierwszy.czas):'brak wyniku'))
    const opis=z=>[z.skad==='zawody'?'z zawodów, '+z.nazwa:z.skad==='dziennik'?'z dziennika, bieg '+km(z.metry):z.skad==='odcinek'?'odcinek treningu'+(z.nazwa?', '+z.nazwa:''):cel?'wpisany przez zawodnika':'wpisany przez Ciebie',z.dzien?dzienPl(z.dzien)+' '+z.dzien.slice(0,4):'bez daty'].join(', ')
    if(pierwszy)el(l,'span',opis(pierwszy))
    if(pierwszy&&!cel)share(l,'Rekord życiowy',[['Czas',czas(pierwszy.czas)],['Dystans',w.dystans]])
    for(const z of reszta)el(l,'span','drugi wynik '+czas(z.czas)+' · '+opis(z))
    if(w.bieznia)el(l,'span','Na bieżni mechanicznej · '+czas(w.bieznia.czas)+(w.bieznia.dzien?' · '+dzienPl(w.bieznia.dzien)+' '+w.bieznia.dzien.slice(0,4):'')+'. Osobno: nie wchodzi do rekordu ani przewidywania.')
    if(w.dawny)el(l,'span','W poprzedniej aplikacji · '+w.dawny.wynik+(w.dawny.rok?' · '+w.dawny.rok:''))
    el(l,'span',p.od===null?'Bez przewidywania. Potrzebny wynik z ostatnich 6 miesięcy na sąsiednim dystansie.':'Przewidywany czas · '+czas(p.od)+' – '+czas(p.do)+' · '+podstawaPrognozy(p.zrodlo))
  }
  el(b,'p','Z dziennika bierzemy cały bieg na dystansie od pełnego do 2% dłuższego. Przewidywanie zakłada równe warunki i przygotowanie do dystansu. Przy maratonie często jest zbyt optymistyczne.','sub')
  if(cel)return
  const d=el(b,'details','','reczny')
  el(d,'summary','Wpisz lub usuń rekord')
  const dystans=lista(d,'Dystans rekordu',Object.keys(NAZWY).map(n=>[n,n]),'10 km')
  const wynik=Object.assign(el(el(d,'label','Czas (gg:mm:ss albo mm:ss)'),'input'),{type:'text',inputMode:'numeric',pattern:'(\\d{1,2}:)?[0-5]?\\d:[0-5]\\d',placeholder:'45:30'})
  const dzien=Object.assign(el(el(d,'label','Dzień biegu (opcjonalnie)'),'input'),{type:'date',max:dzis()})
  const zapisz=async(c,kiedy)=>{
    await api('zapiszRekord',{dystans:dystans.value,wersja:x.rekordy.find(w=>w.dystans===dystans.value).wersja,czas:c,dzien:kiedy})
    await odswiez()
  }
  const rzad=el(d,'div','','wiersz')
  przycisk(rzad,'Zapisz rekord',async()=>{
    wynik.required=true
    if(!wynik.reportValidity()||!dzien.reportValidity())return 'Podaj czas w formacie 45:30 albo 1:45:10.'
    const c=wynik.value.split(':').reduce((n,v)=>n*60+Number(v),0),t=c/NAZWY[dystans.value]*1000
    if(t<140||t>900)return 'Ten czas nie pasuje do dystansu. Maraton i półmaraton wpisz razem z sekundami, na przykład 1:45:10.'
    await zapisz(c,dzien.value||null)
    return 'Zapisano rekord.'
  })
  przycisk(rzad,'Usuń wpisany rekord',async()=>{
    if(!x.rekordy.find(w=>w.dystans===dystans.value).wyniki.some(w=>w.skad==='wpisany'))return 'Na tym dystansie nie ma wpisanego rekordu.'
    await zapisz(null,null)
    return 'Usunięto wpisany rekord.'
  })
}
const zmiana=(a,b,f)=>b?f(a)+' · poprzednio '+f(b):f(a)+' · poprzednio brak'
async function czescRaportu(root,cel,{el,przycisk,lista,api}){
  el(root,'h2','Raport tygodnia i miesiąca')
  const w=el(root,'div','','wiersz'),rodzaj=lista(w,'Raport za',[['tydzien','Tydzień'],['miesiac','Miesiąc']],'tydzien'),wynik=el(root,'div','','zapis')
  wynik.dataset.raportOkresu=''
  let dzien=dzis()
  async function pokaz(){
    const x=await api('raportOkresu',{...(cel?{cel}:{}),rodzaj:rodzaj.value,dzien}),{okres:o,poprzedni:p}=x
    if(!wynik.isConnected)return
    wynik.replaceChildren()
    el(wynik,'h3',dzienPl(o.od)+' – '+dzienPl(o.do)+(x.trwa?' · trwa':''))
    el(wynik,'p','Porównanie z okresem '+dzienPl(p.od)+' – '+dzienPl(p.do)+(x.poprzedniPelny?'':' (tyle samo dni)'))
    const punkty=z=>z.obciazenie.punkty+' pkt'+(z.obciazenie.bezPunktow?' (bez '+ile(z.obciazenie.bezPunktow,'treningu','treningów','treningów')+' bez rodzaju lub czasu)':'')
    el(wynik,'p','Treningi · '+zmiana(o.obciazenie.treningi,p.obciazenie.treningi,String))
    el(wynik,'p','Bieganie · '+zmiana(o.grupy.bieg.metry,p.grupy.bieg.metry,km))
    el(wynik,'p','Obciążenie · '+punkty(o)+' · poprzednio '+(p.obciazenie.treningi?punkty(p):'brak'))
    if(o.najdluzszy)el(wynik,'p','Najdłuższy bieg · '+km(o.najdluzszy.metry)+' · '+dzienPl(o.najdluzszy.dzien))
    el(wynik,'p',o.forma.dzis?'Forma na koniec · CTL '+l1(o.forma.dzis.ctl)+' · ATL '+l1(o.forma.dzis.atl)+' · TSB '+znak(o.forma.dzis.tsb):'Forma na koniec · bez wyniku'+(o.forma.brakow?' · braków '+o.forma.brakow:''))
    if(o.odczucia&&Object.values(o.odczucia).some(Boolean))el(wynik,'p','Odczucia · '+Object.entries({great:'świetnie',good:'dobrze',mid:'przeciętnie',bad:'ciężko'}).filter(([k])=>o.odczucia[k]).map(([k,n])=>n+' '+o.odczucia[k]).join(' / '))
    if(cel&&!o.odczucia)el(wynik,'p','Odczuć nie pokazujemy, bo zawodnik nie dał na to zgody.')
    wierszeRaportu(wynik,o,{el})
    if(o.plan.jednostek)porownanie(wynik,o.grupy,{el})
    planRaportu(wynik,o.plan,{el})
  }
  przycisk(w,'Pokaż okres',pokaz)
  przycisk(w,'Poprzedni okres',()=>{dzien=rodzaj.value==='tydzien'?dodaj(dzien,-7):dodaj(dzien.slice(0,7)+'-01',-1);return pokaz()})
  przycisk(w,'Bieżący okres',()=>{dzien=dzis();return pokaz()})
  await pokaz()
}
async function czescRegeneracji(root,{el,przycisk,api}){
  el(root,'h2','Sen, HRV i tętno spoczynkowe')
  const {zdrowie}=await api('kontekst')
  const mozna=!zdrowie||zdrowie.regeneracja===true,b=el(root,'div','','zapis')
  b.dataset.regeneracja=mozna?'':'zamknięta'
  if(!mozna)return el(b,'p','To dane o zdrowiu. Zapis włączymy, gdy będzie gotowa osobna zgoda na ten rodzaj danych.')
  async function pokaz(){
    const x=await api('regeneracja',{})
    if(!b.isConnected)return
    b.replaceChildren()
    for(const [n,nazwa,f] of [['sen','Sen',v=>Math.floor(v/60)+' h '+v%60+' min'],['hrv','HRV',v=>v+' ms'],['tetno','Tętno spoczynkowe',v=>v+' ud./min']]){
      const t=x.trendy[n]
      el(b,'p',nazwa+' · 7 dni: '+(t.tydzien.srednia===null?'za mało pomiarów ('+t.tydzien.pomiarow+' z 4)':f(t.tydzien.srednia))+' · wcześniejsze 28 dni: '+(t.wczesniej.srednia===null?'za mało pomiarów ('+t.wczesniej.pomiarow+' z 14)':f(t.wczesniej.srednia)))
    }
    const pole=(nazwa,min,max,step=1)=>Object.assign(el(el(b,'label',nazwa),'input'),{type:'number',min,max,step})
    const dzien=Object.assign(el(el(b,'label','Dzień pomiaru'),'input'),{type:'date',required:true,max:x.dzis,min:dodaj(x.dzis,-34),value:x.dzis})
    const sen=pole('Sen w godzinach',0,18,'any'),hrv=pole('HRV w ms',5,300),tetno=pole('Tętno spoczynkowe',25,130)
    const wpis=()=>x.dni.find(w=>w.dzien===dzien.value)
    const wczytaj=()=>{const w=wpis();sen.value=w?.sen==null?'':String(Math.round(w.sen/6)/10);hrv.value=w?.hrv??'';tetno.value=w?.tetno??''}
    dzien.onchange=wczytaj
    wczytaj()
    const r=el(b,'div','','wiersz')
    przycisk(r,'Zapisz pomiar',async()=>{
      if(![dzien,sen,hrv,tetno].every(e=>e.reportValidity()))return 'Popraw zaznaczone pole.'
      if([sen,hrv,tetno].every(e=>e.value===''))return 'Wpisz co najmniej jeden pomiar. Puste pole oznacza brak pomiaru.'
      const n=(e,razy=1)=>e.value===''?null:Math.round(e.valueAsNumber*razy)
      await api('zapiszRegeneracje',{dzien:dzien.value,wersja:wpis()?.wersja??0,sen:n(sen,60),hrv:n(hrv),tetno:n(tetno)})
      await pokaz()
      return 'Zapisano pomiar.'
    })
    przycisk(r,'Usuń pomiar',async()=>{
      if(!wpis())return 'Tego dnia nie ma pomiaru.'
      await api('usunRegeneracje',{dzien:dzien.value,wersja:wpis().wersja})
      await pokaz()
      return 'Usunięto pomiar.'
    })
    for(const w of x.dni.slice(0,14))el(b,'p',dzienPl(w.dzien)+' · '+[w.sen!==null?'sen '+Math.floor(w.sen/60)+' h '+w.sen%60+' min':'',w.hrv!==null?'HRV '+w.hrv+' ms':'',w.tetno!==null?'tętno '+w.tetno:''].filter(Boolean).join(' · '))
    el(b,'p','Te pomiary widzisz tylko Ty. Nie wpływają na formę ani na sygnały. Zależą od urządzenia, więc porównuj tylko wyniki z tego samego.','sub')
  }
  await pokaz()
}
const dzienKrotko=d=>Number(d.slice(8))+'.'+d.slice(5,7)
// Plan obok wykonania z ośmiu tygodni. Opisuje rozliczone jednostki, więc nie ocenia tygodni bez planu.
async function realizacja(root,x,cel,{el,api}){
  const l=x.tygodnie.slice(-8),r=await api('raportTreningow',{...(cel?{cel}:{}),od:l[0].od,do:dodaj(l.at(-1).od,6)})
  if(!root.isConnected||!r.plan.jednostek)return
  const k=karta(root,'Realizacja planu',{znak:'tydzien',klasa:'sig-plan-tygodni'})
  k.dataset.realizacja=''
  for(const t of r.tygodnie.filter(t=>t.plan.jednostek).reverse()){
    const w=el(k,'div','','sig-realizacja')
    el(w,'b',dzienPl(t.od)+(t.do>=x.dzis?' · trwa':''))
    el(w,'span',t.plan.wykonane+' z '+t.plan.jednostek)
    pasekPlanu(w,t.plan,{podpis:false})
  }
  el(k,'b','Razem · '+r.plan.wykonane+' z '+r.plan.jednostek,'sig-razem')
  pasekPlanu(k,r.plan)
  el(k,'p','„Bez danych” to trening bez zapisu w dzienniku. Nie oznacza opuszczonego.','sub')
}
export async function widokAnalizy(cel,n,otworz){
  const {root,el,api}=n,miejsce=el(root,'div')
  async function pokaz(){
    const x=await api('analiza',cel?{cel}:{})
    if(!miejsce.isConnected)return
    miejsce.replaceChildren()
    if(x.podopieczny)el(miejsce,'p',x.podopieczny)
    if(x.sygnaly.length){
      const s=el(miejsce,'div','','uwaga')
      el(s,'b',cel?'Do rozmowy z zawodnikiem':'Warto omówić z trenerem')
      for(const w of x.sygnaly)el(s,'p',SYGNALY_FORMY[w.rodzaj](w)).dataset.sygnal=w.rodzaj
      el(s,'p','Sygnał porównuje liczby z dziennika. To nie jest ocena zdrowia.','sub')
    }
    czescFormy(miejsce,x.forma,cel,n,otworz)
    metoda(miejsce,x.wagi,cel,n)
    el(miejsce,'h2','Obciążenie tydzień po tygodniu')
    // Tydzień bez wpisów to brak danych. Zero punktów wpisalibyśmy tylko wtedy, gdyby trening je miał.
    if(x.tygodnie.some(w=>w.treningi)){
      const g=el(miejsce,'div','','sig-dwa'),od=x.tygodnie.findIndex(w=>w.treningi),l=x.tygodnie.slice(od),wspolne={x:l.map(w=>w.od),etykieta:d=>'Tydzień od '+dzienPl(d),krotko:dzienKrotko,niepelny:l.flatMap((w,i)=>w.trwa?[i]:[])}
      wykres(g,{...wspolne,tytul:'Obciążenie treningowe',opis:'Punkty tygodnia ze wszystkich treningów.',wartosc:v=>v+' pkt',osY:String,dodatkowo:i=>l[i].treningi?ile(l[i].treningi,'trening','treningi','treningów')+(l[i].bezPunktow?' · bez punktów '+l[i].bezPunktow:''):'',serie:[{nazwa:'Obciążenie',rodzaj:'slupek',kolor:KOLORY.forma,wartosci:l.map(w=>w.treningi?w.punkty:null)}]})
      wykres(g,{...wspolne,tytul:'Kilometry biegowe',opis:'Tylko biegi z podanym dystansem.',wartosc:km,osY:v=>String(v/1000),serie:[{nazwa:'Kilometry',rodzaj:'slupek',kolor:KOLORY.druga,wartosci:l.map(w=>w.treningi?w.metry:null)}]})
    }
    await realizacja(miejsce,x,cel,n)
    if(!miejsce.isConnected)return
    const t=el(el(miejsce,'details'),'div','','zapis')
    t.before(Object.assign(document.createElement('summary'),{textContent:'Tygodnie w liczbach'}))
    t.dataset.tygodnie=''
    for(const w of [...x.tygodnie].reverse()){
      const l=el(t,'div','','linia')
      el(l,'b',dzienPl(w.od)+(w.trwa?' · trwa':''))
      el(l,'span',w.treningi?w.punkty+' pkt'+(w.bezPunktow?' · bez punktów '+w.bezPunktow:'')+' · dni '+w.dni+(w.metry?' · bieg '+km(w.metry):''):'brak wpisów')
    }
    czescProfilu(miejsce,x.profil,n)
    czescWskaznikow(miejsce,x.wskazniki,n)
    czescRekordow(miejsce,x,cel,n,pokaz)
  }
  await pokaz()
  for(const [tytul,plik,widok] of [['Tygodnie, miesiące i lata','./widok-trendow.mjs','widokTrendow'],['Rekordy na wszystkich dystansach','./widok-rekordow.mjs','widokRekordow']]){
    const d=el(root,'details','','reczny')
    el(d,'summary',tytul)
    d.ontoggle=()=>{if(d.open&&d.children.length===1)n.przycisk.wykonaj(async()=>(await import(plik))[widok](d,cel,n))}
  }
  await czescRaportu(root,cel,n)
  if(!cel)await czescRegeneracji(root,n)
}
