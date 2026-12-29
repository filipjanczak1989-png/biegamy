import {profil as mojeWyroznienia,odczytajGablote} from './miasto/gablota.mjs'
import {el,ikona,karta,kafel,plytki,pierscien,wykres,KOLORY} from './signature.mjs'
import {km,czas,dzienPl} from './widok-planu.mjs'

// Jedna droga po ekranach o osobie i ludziach. Zawodnik nie wraca do menu, żeby przejść z profilu do odznak.
export const LUDZIE=['Profil','Społeczność','Wyzwania','Pojedynki','Cele','Starty','Odznaki']
export function przejscia(root,typ,{wykonaj},idz){
  const n=el(root,'nav','','sig-przejscia')
  n.setAttribute('aria-label','Profil i społeczność')
  for(const t of LUDZIE){
    const a=el(n,'a',t)
    a.href='#'
    if(t===typ)a.setAttribute('aria-current','page')
    a.onclick=e=>{e.preventDefault();wykonaj(()=>idz(t))}
  }
  const teraz=n.querySelector('[aria-current]')
  n.scrollLeft=Math.max(0,teraz.offsetLeft-n.offsetLeft-24)
}
const WIDZA={prywatny:['Prywatny','Nikt w organizacji nie widzi Twojego profilu.'],znajomi:['Dla znajomych','Profil widzą osoby, które przyjęły Twoje zaproszenie.'],publiczny:['Dla organizacji','Profil widzą wszyscy zawodnicy z Twojej organizacji.']}
const bezBledu=p=>p.catch(e=>{if(['401','409'].includes(e.message))throw e;return null})

// Wizytówka nad profilem. Liczby widzi tylko ta osoba. Inni dostają wyłącznie to, co wynika z wybranej widoczności.
export async function wizytowka(root,s,odznaki,{api,wykonaj},idz){
  const [sport,an,st,k]=await Promise.all([api('heritage',{typ:'sport'}),api('analiza',{}),api('statystykiStartow',{}),api('kontekst')].map(bezBledu))
  if(!root.isConnected)return
  if(sport)await odczytajGablote(api)
  if(!root.isConnected)return
  if(sport&&api.gablota?.profil.size)mojeWyroznienia(root,api.gablota.profil,sport)
  const ja=s.osoby.find(o=>o.id===s.kto),inni=s.osoby.filter(o=>o!==ja),plus=s.nastepna?'+':''
  const g=el(root,'section','','sig-wizytowka')
  g.dataset.wizytowka=''
  const kto=el(g,'div','','sig-kto'),znak=el(kto,'span','','sig-awatar')
  if(ja?.awatar)Object.assign(el(znak,'img'),{src:'data:image/jpeg;base64,'+ja.awatar,alt:''})
  else if(ja)znak.textContent=ja.nazwa.trim()[0].toUpperCase()
  else ikona(znak,'ludzie')
  const opis=el(kto,'div')
  el(opis,'h2',ja?.nazwa??'Twój profil')
  el(opis,'p',[k?.nazwa,ja?WIDZA[ja.widok][0]:'jeszcze nieuzupełniony'].filter(Boolean).join(' · '))
  if(ja)el(opis,'p',['Znajomi · '+inni.filter(o=>o.znajomy).length+plus,'Obserwujesz · '+inni.filter(o=>o.obserwuje).length+plus,'Obserwują Cię · '+inni.filter(o=>o.obserwujeMnie).length+plus].join('   '),'sig-relacje')
  const p=plytki(g),rok=sport?.cele?.find(c=>c.okres==='rok')??sport?.cele?.[2],medale=sport?.historia.filter(b=>b.stan==='ważna')??[]
  if(rok)kafel(p,{nazwa:'W tym roku',wartosc:rok.dni?(rok.metry/1000).toLocaleString('pl-PL',{maximumFractionDigits:0}):'—',jednostka:rok.dni?'km':'',opis:rok.dni?'dni z biegiem · '+rok.dni:'dziennik jest pusty',znak:'bieg',akcja:()=>wykonaj(()=>idz('Cele'))})
  if(sport)kafel(p,{nazwa:'Odznaki',wartosc:String(medale.length),opis:medale.length?'ostatnia · '+(sport.katalog.find(b=>b.id===[...medale].sort((a,b)=>b.czas-a.czas)[0].id)?.name??'osiągnięcie'):'pierwsza czeka',znak:'gotowe',akcja:()=>wykonaj(()=>idz('Odznaki'))})
  if(st){
    const ile=st.lata.reduce((n,l)=>n+l.ukonczone,0)
    kafel(p,{nazwa:'Ukończone starty',wartosc:String(ile),opis:ile?'':'dodaj pierwszy',znak:'start',akcja:()=>wykonaj(()=>idz('Starty'))})
  }
  if(an?.profil?.najdluzszy)kafel(p,{nazwa:'Najdłuższy bieg',wartosc:(an.profil.najdluzszy.metry/1000).toLocaleString('pl-PL',{maximumFractionDigits:1}),jednostka:'km',opis:dzienPl(an.profil.najdluzszy.dzien)+' · ostatnie tygodnie',znak:'forma',akcja:()=>wykonaj(()=>idz('Forma i analiza'))})
  const dwa=el(root,'div','','sig-dwa'),r=karta(dwa,'Rekordy',{znak:'start'}),znane=an?.rekordy.filter(w=>w.wyniki.length)??[]
  for(const w of znane){
    const l=el(r,'div','','sig-rekord')
    el(l,'span',w.dystans)
    el(l,'strong',czas(w.wyniki[0].czas))
    el(l,'small',w.wyniki[0].skad==='zawody'?'z zawodów':w.wyniki[0].skad==='dziennik'?'z dziennika':w.wyniki[0].skad==='odcinek'?'odcinek treningu':'wpisany')
  }
  if(!znane.length)el(r,'p',an?'Nie masz jeszcze rekordu na 5 km, 10 km, w półmaratonie ani maratonie.':'Rekordów nie udało się wczytać.')
  el(r,'button','Zobacz i uzupełnij').onclick=()=>wykonaj(()=>idz('Forma i analiza'))
  const w=karta(dwa,'Kto co widzi',{znak:'ludzie'})
  w.dataset.widocznosc=''
  for(const [co,ktoWidzi] of [
    ['Nazwa i awatar',ja?WIDZA[ja.widok][1]:'Nikt, dopóki nie zapiszesz profilu.'],
    ['Trzy ostatnie odznaki',ja?.kolekcja&&ja.widok==='publiczny'?'Twoja organizacja. Możesz to wyłączyć poniżej.':'Nikt poza Tobą.'],
    ['Wpisy','Przy każdym wpisie wybierasz osobno: tylko Ty, znajomi albo organizacja.'],
    ['Statystyki, rekordy, plan i dziennik','Tylko Ty oraz trener, któremu dasz zgodę.']
  ]){
    const l=el(w,'div','','sig-widzi')
    el(l,'b',co)
    el(l,'span',ktoWidzi)
  }
  const jak=el(w,'details')
  el(jak,'summary','Tak widzą Cię inni')
  const kartka=el(jak,'div','','sig-podglad')
  if(!ja||ja.widok==='prywatny')el(kartka,'p','Nie widzą Cię na liście osób.')
  else{
    const g2=el(kartka,'div','','sig-kto'),z=el(g2,'span','','sig-awatar')
    if(ja.awatar)Object.assign(el(z,'img'),{src:'data:image/jpeg;base64,'+ja.awatar,alt:''})
    else z.textContent=ja.nazwa.trim()[0].toUpperCase()
    const t=el(g2,'div')
    el(t,'b',ja.nazwa)
    const jawne=(ja.odznaki??[]).map(id=>odznaki.find(b=>b.id===id&&!b.hidden)?.name).filter(Boolean)
    if(jawne.length)el(t,'p',jawne.join(' · '))
    el(kartka,'p',ja.widok==='znajomi'?'Widzą to tylko Twoi znajomi.':'Widzi to cała organizacja.','cichy')
  }
  Object.assign(el(w,'a','Zgody dla trenera','sig-przycisk'),{href:'/genesis#zgody'})
}

// Cele jako pierścienie: postęp i liczba obok siebie. Bez ustalonego celu pokazujemy sam wynik, bez wymyślonej miary.
export async function kartyCelow(root,{api}){
  const [w,sport]=await Promise.all([api('wlasne'),api('heritage',{typ:'sport'})].map(bezBledu))
  if(!root.isConnected||!sport)return
  const p=plytki(root),metry=sport.cele[0].metry,cel=w?.cel||null,a=kafel(p,{nazwa:'Ten tydzień',wartosc:sport.cele[0].dni?(metry/1000).toLocaleString('pl-PL',{maximumFractionDigits:1}):'—',jednostka:sport.cele[0].dni?'km':'',opis:cel?'z '+km(cel):'bez celu kilometrów',znak:'bieg'})
  if(cel){a.classList.add('z-pierscieniem');pierscien(a,{wartosc:metry,cel,opis:'Kilometry względem celu tygodnia'})}
  for(const [i,nazwa] of [[1,'Ten miesiąc'],[2,'Ten rok']]){
    const o=sport.cele[i]
    if(o)kafel(p,{nazwa,wartosc:o.dni?(o.metry/1000).toLocaleString('pl-PL',{maximumFractionDigits:1}):'—',jednostka:o.dni?'km':'',opis:o.dni?'dni z biegiem · '+o.dni:'bez zapisanych biegów',znak:i===1?'tydzien':'forma'})
  }
}

// Czas na tym samym dystansie, start po starcie. Oś idzie w dół, bo krótszy czas to lepszy wynik. Potrzebne są co najmniej dwa starty.
export function wykresStartow(root,x){
  const d=x.dystanse.filter(d=>d.starty.length>1)
  if(!d.length)return
  const g=el(root,'div','','sig-dwa')
  for(const {metry,starty} of d)wykres(g,{tytul:'Postęp · '+km(metry),opis:'Wyżej znaczy szybciej.',x:starty.map(s=>s.dzien),etykieta:dzienPl,krotko:t=>Number(t.slice(5,7))+'.'+t.slice(2,4),wartosc:czas,osY:czas,odwrotnie:true,odZera:false,dodatkowo:i=>starty[i].nazwa,serie:[{nazwa:'Czas',kolor:KOLORY.forma,punkty:true,wartosci:starty.map(s=>s.wynik)}]})
}
