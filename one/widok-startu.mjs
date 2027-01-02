import {poraDnia} from './polski.mjs'
import {share} from './design3/share.mjs'
import {postac} from './widok-postaci.mjs'
import {stanDnia,stanZespolu} from './czeslaw/stany.mjs'
import {el,ikona,karta,kafel,plytki,pierscien,pasekPlanu,iskra,niepowodzenie,struktura} from './signature.mjs'
import {dzisWKalendarzu} from './widok-kalendarza.mjs'
import {km,czas,opis,opisWpisu,odcinkiDnia,dzienPl,ile,dodaj,wynik} from './widok-planu.mjs'
import {wyborStartu} from './wybor-startu.mjs'
import {SYGNALY} from './widok-trenera.mjs'
import {wejscieDoWorld,zamkniety} from './laboratorium.mjs'

// Ekrany startowe zawodnika, trenera i właściciela. Same składają to, co już odpowiadają istniejące polecenia, więc nie znają niczego ponad uprawnienia osoby.
const DNI=['Pon','Wt','Śr','Czw','Pt','Sob','Ndz']
const STANY={wykonany:'zrobione',niewykonany:'niewykonany',zaplanowany:'w planie','brak danych':'bez danych',odpoczynek:'wolne'}
const zmianaDostepu=e=>['401','409'].includes(e.message)
const znak=n=>(n>0?'+':'')+String(n).replace('.',',')
// Jedna część ekranu może nie odpowiedzieć, a reszta działa dalej. Zmiana dostępu zamyka całość, jak każdy inny ekran.
const albo=p=>p.catch(e=>{if(zmianaDostepu(e))throw e;return e.message==='428'?{zgoda:false}:null})
const FORMY={'brak wpisów':'Zapisz pierwszy trening','cisza':'Dłuższa przerwa w dzienniku','za krótko':'Potrzeba sześciu tygodni dziennika','braki':'Uzupełnij braki, a policzę formę'}
const OPISY={'przeciążenie':'zmęczenie dużo wyższe niż forma','obciążenie':'budujesz formę','neutralna':'równowaga','optimum':'wypoczęcie dobre na start','świeżość':'duże wypoczęcie'}

export function pasTygodnia(p,t,wybierz){
  const pas=el(p,'ol','','sig-dni')
  pas.setAttribute('aria-label','Ten tydzień')
  for(let i=0;i<7;i++){
    const dzien=dodaj(t.od,i),j=t.jednostki.filter(x=>x.data===dzien),poza=t.pozaPlanem.filter(x=>x.dzien===dzien)
    const w=el(pas,'li'),stan=j.some(x=>x.stan==='wykonany')||!j.length&&poza.length?'wykonany':j.find(x=>x.stan!=='odpoczynek')?.stan??(j.length?'odpoczynek':'pusty')
    w.dataset.stan=stan
    if(dzien===t.dzis)w.setAttribute('aria-current','date')
    const cel=wybierz?el(w,'button'):w
    if(wybierz)cel.onclick=()=>wybierz(dzien)
    // Nazwa dla czytnika zaczyna się od tego, co widać („Wt 22”), więc działa też sterowanie głosem.
    cel.setAttribute('aria-label',dzienPl(dzien).replace(/^\S+/,DNI[i])+' · '+(j.map(x=>opis(x)+', '+(STANY[x.stan]??x.stan)).join(' i ')||(poza.length?'trening poza planem':'bez planu')))
    el(cel,'span',DNI[i]).ariaHidden='true'
    cel.append(' ')
    const k=el(cel,'i')
    k.ariaHidden='true'
    if(stan==='wykonany')ikona(k,'gotowe')
    else k.textContent=String(+dzien.slice(8))
  }
  return pas
}
// „Zaplanuj trening” prowadzi do formularza, a nie na stronę, na której trzeba go dopiero znaleźć.
async function zaplanuj(otworz){
  await otworz('Plan i wykonanie')
  const d=[...document.querySelectorAll('main details.reczny')].find(x=>x.firstElementChild?.textContent==='Zaplanuj własny trening')
  if(!d)return
  d.open=true
  d.scrollIntoView({block:'center'})
  d.querySelector('select,input')?.focus({preventScroll:true})
}
function trescDnia(p,t,{przycisk,otworz,wpisz},wpisy,plan){
  const j=t.jednostki.filter(x=>x.data===t.dzis),poza=t.pozaPlanem.filter(x=>x.dzien===t.dzis),jutro=plan.filter(x=>x.data===dodaj(t.dzis,1)&&x.stan!=='odpoczynek')
  const zrobione=j.filter(x=>x.stan==='wykonany'),treningi=j.filter(x=>x.stan!=='odpoczynek')
  for(const x of j){
    const minuty=x.minuty?x.minuty+' min':x.metry?km(x.metry):''
    el(p,'h2',x.typ)
    if(minuty)el(p,'strong',minuty,'sig-miara')
    if(x.odcinki){
      struktura(p,x.odcinki,odcinkiDnia(x.odcinki))
      const l=el(p,'ul','','sig-odcinki')
      for(const [liczba,co] of odcinkiDnia(x.odcinki))el(el(l,'li'),'b',liczba).after(' '+co)
    }
    if(x.opis){
      const c=el(p,'blockquote',x.opis,'sig-cytat')
      el(c,'cite',x.autor==='trener'?'Od trenera':'Twoja notatka')
    }
    if(x.wykonanie)el(p,'p','Zrobione · '+(x.wykonanie.id?wynik(x.wykonanie):'potwierdzone ćwiczenia mobilności'),'sig-zrobione')
    else if(x.stan==='niewykonany')el(p,'p','Oznaczony jako niewykonany.')
  }
  if(!j.length){
    el(p,'h2',poza.length?'Trening zrobiony':'Dzień bez planu')
    el(p,'p',poza.length?poza.map(w=>[w.grupa==='bieg'?'Bieg':w.rodzaj,w.metry?km(w.metry):'',czas(w.czas)].filter(Boolean).join(' · ')).join(', '):'Odpocznij albo dopisz własny trening.')
  }
  const r=el(p,'div','','wiersz akcje-dnia')
  if(zrobione.length||poza.length)przycisk(r,'Zapisz, jak poszło',()=>otworz('Dziennik treningów'),'glowny')
  else przycisk(r,treningi.length?'Zobacz trening':t.sam?'Zobacz plan':'Zaplanuj trening',()=>treningi.length||t.sam?otworz('Plan i wykonanie'):zaplanuj(otworz),'glowny')
  // Formularz otwiera się wypełniony tym, co jest w planie. Gdy tego dnia jest bieg i coś jeszcze, pierwszy jest bieg.
  const co=treningi.find(x=>x.metry)??treningi[0]
  if(co&&!zrobione.length&&!poza.length)przycisk(r,'Wpisz wykonanie',()=>wpisz?wpisz(co):otworz('Dziennik treningów'))
  // Zajęcia i rezerwacje z tego samego kalendarza. O starcie mówi sekcja „Na teraz”.
  const inne=d=>wpisy.filter(w=>(['zajecia','stanowisko','konsultacja'].includes(w.co)||w.organizacja)&&w.stan!=='odwołana'&&w.dzien===d),dzis=inne(t.dzis)
  if(dzis.length){
    const l=el(p,'ul','','sig-dzis-tez')
    l.setAttribute('aria-label','Dziś także')
    for(const w of dzis)el(l,'li',opisWpisu(w)).dataset.kalendarz=w.co
  }
  const nast=[...jutro.map(x=>[x.typ,x.minuty?x.minuty+' min':x.metry?km(x.metry):''].filter(Boolean).join(' ')),...inne(dodaj(t.dzis,1)).map(w=>[w.godzina,w.nazwa,w.organizacja].filter(Boolean).join(' '))]
  if(nast.length)el(p,'p','Jutro: '+nast.join(', '),'sig-jutro')
}
// Najwyżej trzy sprawy, od najpilniejszej. Gdy nic nie czeka, sekcji nie ma.
function naTeraz({an,tr,st,t},cel){
  const l=[],ost=tr?.wpisy?.[0]
  if(tr?.nowe)l.push(['wiadomosc','Trener odpowiedział pod treningiem','Nowe odpowiedzi · '+tr.nowe,'Dziennik treningów'])
  const start=st?.starty?.filter(x=>x.dzien>=st.dzis&&['plan','zapisany'].includes(x.stan)).sort((a,b)=>a.dzien<b.dzien?-1:1)[0],dni=start&&Math.round((Date.parse(start.dzien)-Date.parse(st.dzis))/86400000)
  if(start&&dni<=14)l.push(['start',dni?ile(dni,'dzień','dni','dni')+' do startu':'Start jest dzisiaj',start.nazwa+' · '+km(start.metry),'Starty'])
  if(ost&&ost.mozna!==false&&!ost.ocena&&!ost.odcinki&&t&&ost.dzien>=dodaj(t.dzis,-2))l.push(['dziennik','Zapisz, jak poszło',dzienPl(ost.dzien)+' · '+(ost.metry?km(ost.metry):czas(ost.czas)),'Dziennik treningów'])
  const niewiadome=t?.jednostki.filter(j=>j.stan==='brak danych')??[]
  if(niewiadome.length)l.push(['tydzien','Rozlicz plan z tego tygodnia',ile(niewiadome.length,'trening','treningi','treningów')+' bez danych o wykonaniu','Plan i wykonanie'])
  else if(an?.forma.stan==='braki')l.push(['forma','Uzupełnij braki w dzienniku','Do policzenia formy brakuje danych · '+an.forma.brakow,'Forma i analiza'])
  if(cel===null&&an?.tygodnie.some(w=>w.treningi))l.push(['cel','Ustal cel tygodnia','Zobaczysz postęp przy każdym biegu',null])
  return l.slice(0,3)
}
function krokiPokaz(p,tytul,kroki,wykonaj){
  const zrobione=kroki.filter(k=>k.gotowe).length
  if(zrobione===kroki.length)return
  const d=el(p,'details','','sig-karta sig-kroki')
  d.dataset.kroki=''
  d.open=zrobione<kroki.length/2
  const s=el(d,'summary',tytul)
  el(s,'span',zrobione+' z '+kroki.length)
  const b=el(d,'progress')
  b.max=kroki.length
  b.value=zrobione
  b.setAttribute('aria-label',tytul)
  const l=el(d,'ol')
  for(const k of kroki){
    const w=el(l,'li')
    w.dataset.gotowe=k.gotowe?'tak':'nie'
    const i=el(w,'i')
    if(k.gotowe)ikona(i,'gotowe')
    const o=el(w,'div')
    el(o,'b',k.nazwa+(k.gotowe?' · zrobione':''))
    el(o,'p',k.opis)
    if(k.gotowe)continue
    if(k.adres)el(w,'a',k.akcja,'sig-przycisk').href=k.adres
    else{
      const n=el(w,'button',k.akcja)
      n.onclick=()=>wykonaj(k.fn)
    }
  }
}

// Drzwi do reszty BiegaMy. Każde mówią jednym zdaniem, co za nimi czeka, a moduł wyłączony albo niedostępny dla tej osoby drzwi nie ma.
const maja=n=>document.documentElement.hasAttribute(n)
export function rzadDrzwi(p,l,wykonaj){
  if(!l.length)return
  const s=el(p,'section','','sig-drzwi')
  s.setAttribute('aria-label','Dokąd teraz')
  for(const [id,nazwa,tekst,fn,samaNazwa] of l){
    const b=el(s,'button')
    b.dataset.drzwi=id
    if(samaNazwa){b.setAttribute('aria-label',nazwa);b.title=tekst}
    b.onclick=()=>wykonaj(fn).then(()=>scrollTo({top:0}))
    const o=el(b,'span')
    el(o,'b',id==='czeslaw'?'Wiesław':nazwa)
    el(o,'small',tekst)
  }
  return s
}
function drzwi(p,{api,wykonaj,otworz,studio,doWorld},ka,dzis){
  const l=[],jezioro=wejscieDoWorld(doWorld)
  if(maja('data-czeslaw'))l.push(['czeslaw','Wiesław','Zapytaj o trening, formę albo start',()=>otworz('Wiesław')])
  if(studio){
    const w=(ka?.wpisy??[]).find(x=>['zajecia','stanowisko'].includes(x.co)&&x.dzien>=dzis&&x.stan!=='obecny')
    l.push(['studio','Moje studio',w?(w.dzien===dzis?'Dziś':dzienPl(w.dzien))+(w.godzina?' '+w.godzina:'')+' · '+w.nazwa:'Zajęcia, stanowiska i karnet',studio])
  }
  if(jezioro)l.push(['jezioro',jezioro.nazwa,jezioro.oznaczenie,jezioro.otworz])
  if(maja('data-heritage')&&!maja('data-dom')&&!zamkniety('Miasto Dobra'))l.push(['miasto','Miasto Dobra','Kilometry, które budują ulice',()=>otworz('Miasto Dobra')])
  if(l.length<2)return
  const s=rzadDrzwi(p,l,wykonaj)
  // Miasto mówi, co dziś rośnie. Ekran na to nie czeka, a bez ulicy zostaje zwykły opis.
  const miasto=s.querySelector('[data-drzwi=miasto] small')
  if(miasto)void api('heritage',{typ:'akcje'}).then(m=>{if(m.udzial&&m.ulica?.metry)miasto.textContent=m.ulica.nazwa+' · '+Math.floor(m.ulica.procent)+'% drogi'}).catch(()=>{})
}
// Trener i obsługa studia: te same drzwi, inne miejsca.
export const drzwiPracy=(p,{wykonaj,otworz,studio,trener=false,czeslaw=true})=>rzadDrzwi(p,[
  ...(studio?[['studio',trener?'Zajęcia w studiu':'Studio OS',trener?'Grafik, obecności i stanowiska':'Kalendarz, recepcja, stanowiska i raporty',studio,!trener]]:[]),
  ...(czeslaw&&maja('data-czeslaw')?[['czeslaw','Wiesław',trener?'Kto wymaga uwagi i kto czeka na odpowiedź':'Wolne miejsca, stanowiska i sprzęt',()=>otworz('Wiesław')]]:[])],wykonaj)

// Zawodnik wybiera, które kafle widzi i w jakiej kolejności. Dzisiejszy trening zostaje zawsze na górze. Wybór jest prywatny i idzie za kontem.
const KAFLE=[['cel','Cel tygodnia',['Cel tygodnia','Kilometry tygodnia']],['tydzien','Plan tygodnia',['Plan tygodnia']],['forma','Forma',['Forma']],['start','Najbliższy start',['Najbliższy start']],['jedzenie','Jedzenie dziś',['Jedzenie dziś']],['ostatnie','Ostatni trening',['Ostatni trening']]]
async function ulozDzien(p,r,{api,przycisk}){
  const x=await api('teczka',{rodzaj:'uklad'}).catch(()=>null)
  if(!x||!p.isConnected)return
  const zapisany=x.wpisy[0],kafle=new Map([...r.children].map(k=>[KAFLE.find(([,,n])=>n.some(t=>k.textContent.startsWith(t)))?.[0],k]))
  let kolejnosc=zapisany?.kolejnosc??KAFLE.map(k=>k[0]),ukryte=new Set(zapisany?.ukryte),wersja=zapisany?.wersja??0
  for(const [id,k] of kafle)if(id)k.dataset.kafel=id
  const uloz=()=>r.replaceChildren(...kolejnosc.filter(id=>!ukryte.has(id)&&kafle.has(id)).map(id=>kafle.get(id)))
  uloz()
  const d=el(p,'details','','sig-uklad')
  d.dataset.blok='uklad-dnia'
  el(d,'summary','Ułóż swój dzień')
  const l=el(d,'ol')
  p.preferencja={
    widok:zapisany?.widok,
    async zapisz(widok){
      const dane={kolejnosc,ukryte:[...ukryte],...(widok?{widok}:{})}
      wersja=(await api('zapiszTeczke',{rodzaj:'uklad',id:'dzien',wersja,dane})).wersja
    }
  }
  const zapisz=async()=>{
    try{await p.preferencja.zapisz(zapisany?.widok)}
    catch(e){if(e.message!=='409')throw e;return 'Układ zmienił się na innym urządzeniu. Odśwież stronę.'}
    uloz()
    rysuj()
    return 'Zapisano układ dnia.'
  }
  function rysuj(){
    l.replaceChildren()
    for(const [i,id] of kolejnosc.entries()){
      const nazwa=KAFLE.find(k=>k[0]===id)[1],w=el(l,'li','','wiersz')
      el(w,'span',nazwa+(ukryte.has(id)?' · ukryte':''))
      if(i)przycisk(w,'Wyżej',()=>{kolejnosc=kolejnosc.toSpliced(i-1,2,id,kolejnosc[i-1]);return zapisz()}).setAttribute('aria-label','Wyżej · '+nazwa)
      przycisk(w,ukryte.has(id)?'Pokaż':'Ukryj',()=>{ukryte[ukryte.has(id)?'delete':'add'](id);return zapisz()}).setAttribute('aria-label',(ukryte.has(id)?'Pokaż · ':'Ukryj · ')+nazwa)
    }
  }
  rysuj()
}
// Odprawa w granicach roli. Nie przenosimy historii ani stanu do pamięci przeglądarki.
// nastroj: stan postaci policzony z tego, co i tak stoi na ekranie (czeslaw/stany.mjs). Postać nie wie nic więcej.
export async function odprawa(p,api,przycisk,otworz,{trener=false,nastroj='spoczynek',jednostka=null}={}){
  if(!maja('data-czeslaw'))return
  const b=el(p,'section','','s4-brief'),figura=document.documentElement.dataset.postac?postac(b):null
  figura?.stan('namysl',{trwale:true})
  const tekst=el(b,'div')
  el(tekst,'small',trener?'Wiesław  /  Zespół':'Wiesław  /  Na dziś')
  const lead=el(tekst,'p','Sprawdzam plan…')
  przycisk(b,'Porozmawiaj',()=>otworz('Wiesław'))
  // Na wolnym komputerze pierwsza odprawa potrafi nie zdążyć. Serwer liczy dalej, więc pytamy jeszcze raz, zamiast mówić, że jej nie ma.
  const pytaj=async(razy=2)=>{
    try{return await api('czeslawStart',{miejsce:trener?'panel':'ogolne'})}catch(e){
      if(!razy||!b.isConnected||e.message!=='503'&&e.name!=='TimeoutError')throw e
      lead.textContent=trener?'Zbieram dane zespołu. To pierwszy odczyt dzisiaj…':'Zbieram Twoje dane…'
      await new Promise(r=>setTimeout(r,1500))
      return pytaj(razy-1)
    }
  }
  try{
    const {odprawa:o}=await pytaj()
    if(!b.isConnected)return
    lead.textContent=o?.czesci?.[0]?.tekst??'Nie mam jeszcze informacji na dziś.'
    figura?.stan(o?.czesci?.length?nastroj:'spoczynek',{znakow:lead.textContent.length})
    // Nie chowamy porad i ostrzeżeń. Zwijamy wyłącznie powtórzenie nazwy i dystansu.
    const prefiks='Dziś w planie: '+jednostka+' '
    const kopia=jednostka&&lead.textContent.startsWith(prefiks)&&/^\d+([,.]\d+)? km\.?$/.test(lead.textContent.slice(prefiks.length))
    if(kopia||o?.czesci?.length>1){
      const wiecej=el(tekst,'details')
      el(wiecej,'summary','Cała odprawa')
      // Zostaw na wierzchu pierwszą informację, której nie ma w nagłówku treningu.
      const skrot=kopia&&p.closest?.('.pf-side')&&o.czesci.length>1
      if(kopia){
        if(skrot){
          el(wiecej,'p',lead.textContent)
          lead.textContent=o.czesci[1].tekst
          if(/^W tym tygodniu masz już [0-9,.]+ km z [0-9,.]+ km celu\.$/.test(lead.textContent)&&p.querySelector('.pf-week progress'))wiecej.append(lead)
        }else wiecej.append(lead)
      }
      for(const x of o.czesci.slice(skrot?2:1))el(wiecej,'p',x.tekst)
    }
  }catch{
    if(!b.isConnected)return
    figura?.stan('spoczynek')
    lead.textContent='Odprawa jest teraz niedostępna.'
  }
}

// Powrót z World. Dystans i punkty są z zapisanego wyniku gry, a zdanie mówi, co z nimi dalej: nic, czego człowiek sam nie wpisze.
export function wynikZWorld(p,{odcinki,metry,punkty,zrodlo,wykonanie},{przycisk,otworz,doWorld}){
  const k=el(p,'section','','s4-powrot')
  k.setAttribute('aria-label','Powrót z World')
  const figura=postac(k,{rozmiar:84}),t=el(k,'div')
  figura.stan('radosc')
  el(t,'small','Wracasz z World · wynik z gry')
  el(t,'strong',metry.toLocaleString('pl-PL')+' m wirtualnie')
  el(t,'p',(odcinki>1?ile(odcinki,'odcinek','odcinki','odcinków')+' · ':'')+punkty.toLocaleString('pl-PL')+' pkt · '+(zrodlo==='gra'?'sterowanie z klawiatury':'ruch z symulatora napędu'))
  if(wykonanie)el(t,'p',wykonanie)
  el(t,'p','Ta trasa zostaje w historii World. Dziennik, cel tygodnia i rekordy liczą tylko prawdziwe biegi.')
  const r=el(t,'div','','wiersz')
  przycisk(r,'Wpisz prawdziwy trening',()=>otworz('Dziennik treningów'))
  const jezioro=wejscieDoWorld(doWorld)
  if(jezioro)przycisk(r,'Jeszcze raz',jezioro.otworz)
  przycisk(r,'Zamknij',()=>k.remove())
}

export async function centrumDnia(p,{api,przycisk,otworz,ustalCel,a,studio=null,doWorld=null,wpisz=null,zWorld=null}){
  // Dzień podaje serwer razem z planem, bo zegar tego urządzenia może się mylić. Czeka na niego tylko to, co od dnia zależy.
  const wykonaj=przycisk.wykonaj,zPlanem=albo(api('tydzienPlanu',{})),razem=['analiza','mojeStarty','treningi','profilSportowy','mojKalendarz'].map(typ=>{const x=albo(api(typ,{}));x.catch(()=>{});return x})
  const t=await zPlanem,dzien=t?.dzis??new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
  // W niedzielę „jutro” leży już w następnym tygodniu.
  const pon=dodaj(dzien,1),niedziela=new Date(dzien+'T12:00Z').getUTCDay()===0
  const [an,st,tr,pr,ka,zy,t2,ka2]=await Promise.all([...razem,...[api('zywienie',{data:dzien}),...(niedziela?[api('tydzienPlanu',{od:pon}),api('mojKalendarz',{od:pon})]:[])].map(albo)])
  if(!p.isConnected)return
  const pora=poraDnia(Date.now())
  const startDzis=st?.starty?.find(x=>x.dzien===dzien&&['plan','zapisany'].includes(x.stan))
  p.dane={t,tr,st,startDzis,a,pora,dzien,jutro:pon,kolejny:niedziela?t2:t}
  const rekord=an?.rekordy?.find(w=>w.wyniki[0]?.dzien===dodaj(dzien,-1))
  const metry=a.metry.reduce((n,m)=>n+m,0)
  if(zWorld)wynikZWorld(p,zWorld,{przycisk,otworz,doWorld})
  const pas=el(p,'div','','s4-top')
  pas.dataset.pora=pora
  const dzis=el(pas,'section','','sig-start sig-dzisiaj')
  const boczny=el(pas,'div','','s4-side')
  const dzisiejsze=t?.jednostki.filter(x=>x.data===t.dzis&&x.stan!=='odpoczynek')??[]
  void odprawa(boczny,api,przycisk,otworz,{nastroj:stanDnia({pierwszyRaz:tr?.ile===0,treningi:dzisiejsze.length,wykonane:dzisiejsze.filter(x=>x.stan==='wykonany').length,rekord:!!rekord})})
  const stan=el(boczny,'section','','s4-cel')
  el(stan,'small',startDzis?'Dzisiaj start':rekord?'Wczorajszy rekord':a.cel?'Cel tygodnia':'Ten tydzień')
  el(stan,'strong',startDzis?.nazwa??rekord?.dystans??(a.metry.length?km(metry):'Brak biegów'))
  if(startDzis)przycisk(stan,'Otwórz starty',()=>otworz('Starty'))
  else if(rekord)share(stan,'Rekord życiowy',[['Dystans',rekord.dystans],['Czas',czas(rekord.wyniki[0].czas)]])
  else if(a.cel){
    el(stan,'p',metry>=a.cel?'Cel osiągnięty':'Do celu · '+km(a.cel-metry))
    const prog=el(stan,'progress')
    prog.max=a.cel;prog.value=Math.min(metry,a.cel);prog.setAttribute('aria-label','Cel tygodniowy · '+km(a.cel))
    if(metry>=a.cel)share(stan,'Cel osiągnięty',[['Bieg',km(metry)]],'dzien')
  }else przycisk(stan,'Ustal cel',ustalCel)
  const najblizszy=st?.starty?.filter(x=>x.dzien>dzien&&['plan','zapisany'].includes(x.stan)).sort((a,b)=>a.dzien.localeCompare(b.dzien))[0]
  if(!startDzis&&najblizszy)el(stan,'p',dzienPl(najblizszy.dzien)+' · '+najblizszy.nazwa)
  if(an?.forma?.stan==='policzona')el(stan,'p','Świeżość '+znak(an.forma.dzis.tsb))
  dzis.dataset.centrum='dzień'
  if(maja('data-czeslaw')){
    const w=przycisk(dzis,'Wiesław',()=>otworz('Wiesław'))
    w.classList.add('s4-kontakt','s4-mobile')
  }
  const g=el(dzis,'p','','sig-nad')
  g.append(pora+' · '+new Date(dzien+'T12:00Z').toLocaleDateString('pl-PL',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}))
  if(t){
    trescDnia(dzis,t,{przycisk,otworz,wpisz},[ka,ka2].flatMap(k=>k?.wpisy??[]),[t,t2].flatMap(x=>x?.jednostki??[]))
    const podglad=el(dzis,'div','','ds-dzien')
    const tresc=el(podglad,'div')
    tresc.setAttribute('aria-live','polite')
    const pas=pasTygodnia(podglad,t,data=>{
      const plan=t.jednostki.filter(x=>x.data===data)
      const dodatkowe=t.pozaPlanem.filter(x=>x.dzien===data)
      const inne=(ka?.wpisy??[]).filter(w=>w.dzien===data&&(!['trening','aktywnosc'].includes(w.co)||w.organizacja))
      tresc.replaceChildren()
      el(tresc,'b',dzienPl(data))
      for(const x of plan)el(tresc,'p',opis(x)+' · '+(STANY[x.stan]??x.stan))
      for(const x of dodatkowe)el(tresc,'p','Poza planem · '+x.rodzaj)
      for(const x of inne)el(tresc,'p',opisWpisu(x))
      if(!plan.length&&!dodatkowe.length&&!inne.length)el(tresc,'p','Brak wpisów w tym dniu.')
      for(const w of pas.children)w.firstElementChild.setAttribute('aria-pressed',String(w.dataset.data===data))
    })
    for(const [i,w] of Array.from(pas.children).entries())w.dataset.data=dodaj(t.od,i)
    podglad.prepend(pas)
    el(tresc,'span','Wybierz dzień, aby podejrzeć plan tygodnia.')
    dzis.dataset.sport=t.jednostki.some(x=>x.data===t.dzis&&x.stan!=='odpoczynek')?'trening':'wolne'
  }else niepowodzenie(dzis,'Nie udało się wczytać planu. Odśwież stronę za chwilę.')
  const sprawy=naTeraz({an,tr,st,t},a.cel)
  if(sprawy.length){
    const k=el(p,'section','','sig-sprawy')
    k.setAttribute('aria-label','Na teraz')
    for(const [z,tytul,tekst,cel] of sprawy){
      const b=el(k,'button')
      ikona(b,z)
      const o=el(b,'span')
      el(o,'b',tytul)
      el(o,'small',tekst)
      b.onclick=()=>cel?wykonaj(()=>otworz(cel)):ustalCel()
    }
  }
  drzwi(p,{api,wykonaj,otworz,studio,doWorld},ka,dzien)
  const r=plytki(p)
  if(a.cel){
    const k=kafel(r,{nazwa:'Cel tygodnia',wartosc:km(metry),opis:metry>=a.cel?'z '+km(a.cel)+' · cel osiągnięty':'z '+km(a.cel),znak:'cel',akcja:ustalCel})
    k.classList.add('z-pierscieniem')
    pierscien(k,{wartosc:metry,cel:a.cel,opis:'Realizacja celu tygodnia'})
  }else kafel(r,{nazwa:'Kilometry tygodnia',wartosc:a.metry.length?km(metry):'—',opis:a.metry.length?ile(a.metry.length,'bieg','biegi','biegów'):'bez biegów w tym tygodniu',znak:'cel',akcja:ustalCel})
  if(t){
    const plan=t.jednostki.filter(j=>j.stan!=='odpoczynek'),n=s=>plan.filter(j=>j.stan===s).length
    const k=kafel(r,{nazwa:'Plan tygodnia',wartosc:plan.length?n('wykonany')+' z '+plan.length:'—',opis:plan.length?'':'brak treningów w planie',znak:'tydzien',akcja:()=>wykonaj(()=>otworz('Plan i wykonanie'))})
    if(plan.length)pasekPlanu(k,{wykonane:n('wykonany'),niewykonane:n('niewykonany'),brakDanych:n('brak danych'),przedNami:n('zaplanowany')})
  }
  if(an){
    const f=an.forma,jest=f.stan==='policzona'
    const k=kafel(r,{nazwa:'Forma',wartosc:jest?znak(f.dzis.tsb):'—',jednostka:jest?'świeżość':'',opis:jest?OPISY[f.opis]??f.opis:FORMY[f.stan]??'Za mało danych',znak:'forma',akcja:()=>wykonaj(()=>otworz('Forma i analiza'))})
    if(jest)iskra(k,f.seria.map(x=>x.ctl))
  }
  const start=st?.starty?.filter(x=>x.dzien>=st.dzis&&['plan','zapisany'].includes(x.stan)).sort((x,y)=>x.dzien<y.dzien?-1:1)[0]
  if(st){
    const dni=start&&Math.round((Date.parse(start.dzien)-Date.parse(st.dzis))/86400000)
    kafel(r,{nazwa:'Najbliższy start',wartosc:start?dni?ile(dni,'dzień','dni','dni'):'dziś':'—',opis:start?start.nazwa+' · '+km(start.metry):'wybierz bieg, który Cię kręci',znak:'start',akcja:()=>wykonaj(()=>otworz('Starty'))})
  }
  if(zy?.dzien){
    const jest=zy.dzien.lista.length
    kafel(r,{nazwa:'Jedzenie dziś',wartosc:jest?zy.dzien.kcal.toLocaleString('pl-PL'):'—',jednostka:jest?'kcal':'',opis:!jest?'bez wpisów, a to nie zero':zy.cel.kcal?'cel · '+zy.cel.kcal.toLocaleString('pl-PL')+' kcal':ile(jest,'posiłek','posiłki','posiłków'),znak:'jedzenie',akcja:()=>wykonaj(()=>otworz('Dziennik żywieniowy'))})
  }
  const ost=tr?.wpisy?.[0]
  if(ost)kafel(r,{nazwa:'Ostatni trening',wartosc:ost.metry?km(ost.metry):czas(ost.czas),opis:[dzienPl(ost.dzien),ost.grupa==='bieg'?ost.rodzaj??'Bieg':ost.rodzaj].join(' · '),znak:'bieg',akcja:()=>wykonaj(()=>otworz('Dziennik treningów'))})
  if(maja('data-beta'))await ulozDzien(p,r,{api,przycisk})
  const wybor=wyborStartu()?.cel?wyborStartu().nazwa:null
  if(tr&&t&&pr)krokiPokaz(p,'Pierwsze kroki'+(wybor?' · '+wybor:''),[
    {nazwa:'Zapisz pierwszy trening',opis:'Bieg, rower albo siła. Od niego zaczyna się dziennik i forma.',gotowe:tr.ile>0,akcja:'Otwórz dziennik',fn:()=>otworz('Dziennik treningów')},
    {nazwa:'Miej plan na tydzień',opis:'Dopisz własny trening albo użyj generatora. Plan trenera pojawi się tu sam.',gotowe:t.jednostki.length>0,akcja:'Zaplanuj',fn:()=>zaplanuj(otworz)},
    {nazwa:'Ustal cel tygodnia',opis:'Kilometry, które chcesz przebiec. Możesz go zmienić w każdej chwili.',gotowe:a.cel!==null&&a.cel!==undefined,akcja:'Ustal cel',fn:ustalCel},
    {nazwa:'Powiedz, jak biegasz',opis:'Dni treningowe, główny dystans i Twój cel własnymi słowami.',gotowe:pr.wypelniono>0,akcja:'Wypełnij profil',fn:()=>otworz('Profil sportowy')}
  ],wykonaj)
}

export async function pulpitTrenera(p,{api,przycisk,otworz,beta,nowe=0,studio=null}){
  const wykonaj=przycisk.wykonaj,[b,z,ka]=await Promise.all([api('porannyBrief',{}),api('panelTrenera',{strona:0}),api('mojKalendarz',{})].map(p=>p.catch(e=>{if(zmianaDostepu(e)||e.message==='403')throw e;return null})))
  if(!p.isConnected)return b
  if(!b||!z){
    niepowodzenie(p,'Nie udało się wczytać pulpitu zespołu. Planowanie poniżej działa dalej.')
    return b
  }
  void odprawa(p,api,przycisk,otworz,{trener:true,nastroj:stanZespolu({uwagi:b.uwaga.length,osob:b.osob})})
  // Zero osób z planem i brak wglądu w plan to dwie różne odpowiedzi.
  const widac=b.pelnyWglad,nic=b.osob>0&&!widac,czesc=widac<b.osob
  const r=plytki(p),dzis=new Set(b.planDzis.map(x=>x.id)).size,w=s=>b.planWczoraj.filter(x=>x.stan===s).length
  kafel(r,{nazwa:'Dziś trenuje',wartosc:nic?'—':String(dzis),opis:nic?'nie widać niczyjego planu':'z '+ile(widac,'osoby','osób','osób')+(czesc?' z pełną zgodą':' w zespole'),znak:'bieg',akcja:()=>wykonaj(()=>otworz('Poranny przegląd'))})
  const k=kafel(r,{nazwa:'Wczoraj wykonane',wartosc:b.planWczoraj.length?w('wykonany')+' z '+b.planWczoraj.length:'—',opis:b.planWczoraj.length?'':nic?'nie widać niczyjego planu':czesc?'nikt z pełną zgodą nie miał treningu':'nikt nie miał treningu',znak:'gotowe',akcja:()=>wykonaj(()=>otworz('Poranny przegląd'))})
  if(b.planWczoraj.length)pasekPlanu(k,{wykonane:w('wykonany'),niewykonane:w('niewykonany'),brakDanych:w('brak danych')})
  kafel(r,{nazwa:'Wymaga uwagi',wartosc:String(b.uwaga.length),opis:b.uwaga.length?'od najpilniejszej sprawy':'nikt nie czeka',znak:'uwaga',ton:b.uwaga.length?'uwaga':'',akcja:()=>wykonaj(()=>otworz('Poranny przegląd'))})
  kafel(r,{nazwa:'Starty w 14 dni',wartosc:String(b.starty.length),opis:b.starty[0]?dzienPl(b.starty[0].dzien)+' · '+b.starty[0].nazwa:'nic w najbliższym czasie',znak:'start',akcja:()=>wykonaj(()=>otworz(beta?'Zawody':'Poranny przegląd'))})
  if(nowe){
    const pas=el(p,'div','','sig-nowe')
    przycisk(pas,'Nowe wiadomości od podopiecznych · '+nowe,()=>otworz('Rozmowy'))
  }
  if(ka?.wpisy.length){
    const x=karta(p,'Twój dzień',{znak:'tydzien'})
    dzisWKalendarzu(x,ka,{el,akcja:m=>przycisk(m,'Cały kalendarz',()=>otworz('Kalendarz'))})
    if(x.childElementCount<2)x.remove()
  }
  const siatka=el(p,'div','','sig-dwa')
  const u=karta(siatka,'Do sprawdzenia',{znak:'uwaga'})
  const grupy=el(u,'div','','wiersz')
  const osobyUW=el(u,'div')
  const kategorie=[['Wszyscy',null],['Czekają na odpowiedź',['czeka na odpowiedź']],['Bez planu',['brak planu na 7 dni']],['Do rozliczenia',['niewykonane treningi','brak danych o wykonaniu','późny zapis inny niż plan','wykonanie inne niż plan']]]
  function pokazUwagi(wybor){
    osobyUW.replaceChildren()
    const rodzaje=kategorie[wybor][1]
    const lista=b.uwaga.filter(o=>!rodzaje||o.sygnaly.some(x=>rodzaje.includes(x.rodzaj)))
    for(const [i,btn] of [...grupy.children].entries())btn.setAttribute('aria-pressed',String(i===wybor))
    if(!lista.length&&b.uwaga.length)el(osobyUW,'p','W tej kategorii nie ma spraw.')
    for(const o of lista.slice(0,6)){
      const n=el(osobyUW,'button','','sig-osoba')
      el(n,'b',o.nazwa)
      el(n,'span',o.sygnaly.map(x=>SYGNALY[x.rodzaj](x)).join(' · '))
      const dokad=wybor===1||(!wybor&&o.sygnaly[0].rodzaj==='czeka na odpowiedź')||!o.plan?'Dziennik treningów':'Plan i wykonanie'
      n.onclick=()=>wykonaj(()=>otworz(dokad,o.id))
    }
    if(lista.length>6)przycisk(osobyUW,'Pełny przegląd zespołu',()=>otworz('Poranny przegląd'))
  }
  if(b.uwaga.length){
    for(const [i,[opis,rodzaje]] of kategorie.entries()){
      const ile=b.uwaga.filter(o=>!rodzaje||o.sygnaly.some(x=>rodzaje.includes(x.rodzaj))).length
      el(grupy,'button',opis+' · '+ile).onclick=()=>pokazUwagi(i)
    }
    pokazUwagi(0)
  }
  if(!b.uwaga.length)el(u,'p','Nikt nie czeka na odpowiedź ani na plan.')
  const t=karta(siatka,'Realizacja planu w tym tygodniu',{znak:'tydzien'}),osoby=z.osoby.filter(o=>o.tydzien).slice(0,8)
  if(!osoby.length)el(t,'p','Nie ma jeszcze osób, które dały Ci zgodę na plan i treningi.')
  for(const o of osoby){
    const plan=o.tydzien.plan,bieg=o.tydzien.grupy.bieg,l=el(t,'div','','sig-realizacja')
    el(l,'b',o.nazwa)
    el(l,'span',(plan.jednostek?plan.wykonane+' z '+plan.jednostek+(plan.czesciowe?', częściowo '+plan.czesciowe:''):'bez planu')+(bieg?.metry?' · '+km(bieg.metry):''))
    if(plan.jednostek)pasekPlanu(l,plan,{podpis:false})
  }
  if(osoby.length){
    const l=el(t,'div','','sig-legenda')
    for(const [s,n] of [['wykonane','wykonane'],['niewykonane','niewykonane'],['brakDanych','bez danych'],['przedNami','przed nami']]){
      const x=el(l,'span')
      el(x,'i').dataset.stan=s
      x.append(n)
    }
  }
  drzwiPracy(p,{wykonaj,otworz,studio,trener:true})
  krokiPokaz(p,'Pierwsze kroki trenera',[
    {nazwa:'Zaproś zawodnika',opis:'Zaproszenie wyślesz z zakładki „Zaproszenia organizacji” w Moim koncie. Zawodnik sam decyduje, co Ci pokaże.',gotowe:b.osob>0||b.bezZgody>0,akcja:'Moje konto',adres:'/genesis#konto'},
    {nazwa:'Poczekaj na zgodę',opis:'Dane zobaczysz dopiero, gdy zawodnik udostępni plan i treningi.',gotowe:z.osoby.some(o=>o.zakresy.plan&&o.zakresy.treningi),akcja:'Zobacz zespół',fn:()=>otworz('Zespół')},
    {nazwa:'Ułóż pierwszy plan',opis:'W kalendarzu zawodnika albo jako szkic dla kilku osób naraz.',gotowe:osoby.some(o=>o.tydzien.plan.jednostek)||b.planDzis.length>0,akcja:'Warsztat planów',fn:()=>otworz('Warsztat planów')}
  ],wykonaj)
  return b
}

// Właściciel zaczyna od zajęć, terminów i ludzi. Kroki czytają stan studia, więc same znikają, gdy studio działa.
export function krokiStudia(p,s,{wykonaj,pokazMiejsce}){
  krokiPokaz(p,'Uruchom studio',[
    {nazwa:'Dodaj zajęcia',opis:'Nazwa, godzina i liczba miejsc.',gotowe:s.zajecia.length>0,akcja:'Dodaj zajęcia',fn:()=>pokazMiejsce('.nowe-zajecia')},
    {nazwa:'Ułóż cotygodniowe terminy',opis:'Wybierz wzór i dni. Pojedynczy termin możesz potem odwołać.',gotowe:s.zajecia.some(z=>z.data),akcja:'Ułóż terminy',fn:()=>pokazMiejsce('.cykl-grafiku')},
    {nazwa:'Zaproś zespół i klientów',opis:'Trenera, recepcję i klientów zaprosisz w Moim koncie. Każdy dostaje tylko swoją rolę.',gotowe:s.klienci.length>0,akcja:'Moje konto',adres:'/genesis#konto'}
  ],wykonaj)
}

// Nazwa zakładki to skrót nazwy ekranu: „Tydzień” otwiera „Mój tydzień”, a „Żywienie” dziennik żywieniowy.
const NAWIGACJA={
  zawodnik:[['Tydzień','bieg',null],['Plan','tydzien','Plan i wykonanie'],['Dziennik','dziennik','Dziennik treningów'],['Forma','forma','Forma i analiza'],['Żywienie','jedzenie','Dziennik żywieniowy']],
  trener:[['Planowanie','bieg',null],['Zespół','ludzie','Zespół'],['Kalendarz','tydzien','Kalendarz'],['Warsztat','dziennik','Warsztat planów'],['Rozmowy','wiadomosc','Rozmowy'],['Zawody','start','Zawody']]
}
export function nawigacja(p,rola,{wykonaj,otworz,pokaz,root}){
  p.replaceChildren()
  const l=NAWIGACJA[rola]
  p.hidden=!l
  if(!l)return
  const oznacz=()=>{for(const b of p.children)b.dataset.cel===(root.dataset.ekran??'')?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current')}
  for(const [nazwa,z,cel] of l){
    const b=el(p,'button')
    ikona(b,z)
    b.append(nazwa)
    b.dataset.cel=cel??''
    b.onclick=()=>wykonaj(()=>cel?otworz(cel):pokaz()).then(()=>scrollTo({top:0}))
  }
  p.obserwator?.disconnect()
  p.obserwator=new MutationObserver(oznacz)
  p.obserwator.observe(root,{attributes:true,attributeFilter:['data-ekran']})
  oznacz()
}
