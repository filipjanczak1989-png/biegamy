// Mini prezentacje dla Wiesława: 3–6 ekranów z liczb i wykresów. Tu powstaje tylko obraz: fakty przychodzą z kontraktów
// (biegamy-prezentacja-v1 dla jednego biegu, biegamy-okres-v1 dla okresu), a komentarz Wiesława ma swoje miejsce na każdym ekranie
// i przychodzi z zewnątrz jako gotowy tekst. Bez modelu językowego i bez głosu.
import {zegar} from './karty.mjs'
import {tygodnie} from './dane.mjs'
export const WERSJA='biegamy-pokaz-v1'
const ile=(x,n=0)=>x.toLocaleString('pl-PL',{minimumFractionDigits:n,maximumFractionDigits:n})
const km=m=>ile(m/1000,m>=100000?0:1),L=(nazwa,wartosc,jednostka='',uwaga=null)=>({nazwa,wartosc,jednostka,...(uwaga?{uwaga}:{})})
const dzienKrotko=d=>Number(d.slice(8))+'.'+d.slice(5,7)
const zmiana=(teraz,przedtem)=>przedtem>0?(teraz>=przedtem?'+':'−')+ile(Math.abs(teraz/przedtem-1)*100)+'% wobec poprzedniego okresu':null
const slupkiDni=o=>({rodzaj:'slupek',opis:'km',x:o.dni.map(d=>dzienKrotko(d.data)),serie:[{nazwa:'Dystans',wartosci:o.dni.map(d=>d.metry?d.metry/1000:null)}]})
const slupkiTyg=(t,pole='metry')=>({rodzaj:'slupek',opis:pole==='metry'?'km':'h',x:t.map(w=>dzienKrotko(w.od)),serie:[{nazwa:pole==='metry'?'Dystans w tygodniu':'Czas w tygodniu',wartosci:t.map(w=>w[pole]?(pole==='metry'?w.metry/1000:w.sekundy/3600):null)}]})
const ekranOkresu=(id,tytul,o,wykres)=>({id,tytul,liczby:[L('Dystans',km(o.metry),'km',o.poprzedni?zmiana(o.metry,o.poprzedni.metry):null),L('Czas',zegar(o.sekundy)),L('Treningi',String(o.treningow)),...(o.podejscia?[L('Podejścia',ile(o.podejscia),'m')]:[])],wykres})
const regularnosc=o=>{const t=tygodnie(o.dni),akt=t.filter(w=>w.treningow>0).length;return {id:'regularnosc',tytul:'Regularność',liczby:[L('Tygodnie z treningiem',akt+' z '+t.length),L('Średnio w tygodniu',km(o.metry/Math.max(1,t.length)),'km'),L('Najdłuższy trening',km(Math.max(...o.dni.map(d=>d.metry??0))),'km')],wykres:{rodzaj:'slupek',opis:'treningi',x:t.map(w=>dzienKrotko(w.od)),serie:[{nazwa:'Treningi w tygodniu',wartosci:t.map(w=>w.treningow||null)}]}}}

// Budowniczy każdej prezentacji oddaje listę ekranów; ekran bez danych oddaje null i trafia do „brakuje”.
export const PREZENTACJE={
  tydzien:{nazwa:'Mój tydzień',potrzebuje:'okres',ekrany:({okres:o})=>[
    ekranOkresu('suma','Tydzień w liczbach',o,null),
    {id:'dni',tytul:'Dzień po dniu',liczby:[L('Dni w ruchu',o.dni.filter(d=>d.metry>0).length+' z '+o.dni.length),L('Najdłuższy',km(Math.max(...o.dni.map(d=>d.metry))),'km')],wykres:slupkiDni(o)},
    o.poprzedni?{id:'porownanie',tytul:'A tydzień wcześniej',liczby:[L('Dystans teraz',km(o.metry),'km'),L('Poprzednio',km(o.poprzedni.metry),'km'),L('Treningi',o.treningow+' i '+o.poprzedni.treningow)],wykres:{rodzaj:'slupek',opis:'km',x:['poprzedni','ten'],serie:[{nazwa:'Dystans',wartosci:[o.poprzedni.metry/1000,o.metry/1000]}]}}:null]},
  dni30:{nazwa:'Ostatnie 30 dni',potrzebuje:'okres',ekrany:({okres:o})=>[ekranOkresu('suma','30 dni w liczbach',o,null),{id:'tygodnie',tytul:'Tydzień po tygodniu',liczby:[L('Najmocniejszy tydzień',km(Math.max(...tygodnie(o.dni).map(w=>w.metry))),'km')],wykres:slupkiTyg(tygodnie(o.dni))},regularnosc(o),
    {id:'dlugie',tytul:'Długie wybiegania',liczby:tygodnie(o.dni).filter(w=>w.najdluzszy>0).slice(-4).map(w=>L('Tydzień od '+dzienKrotko(w.od),km(w.najdluzszy),'km')),wykres:{rodzaj:'linia',opis:'km',x:tygodnie(o.dni).map(w=>dzienKrotko(w.od)),serie:[{nazwa:'Najdłuższy trening tygodnia',wartosci:tygodnie(o.dni).map(w=>w.najdluzszy?w.najdluzszy/1000:null)}]}}]},
  zawody:{nazwa:'Przygotowania do zawodów',potrzebuje:'okres i start',ekrany:({okres:o,start})=>start?[
    {id:'cel',tytul:start.nazwa,liczby:[L('Dystans',start.dystans),L('Do startu',String(start.dniDo),start.dniDo===1?'dzień':'dni'),...(start.cel?[L('Cel',zegar(start.cel))]:[])],wykres:null},
    {id:'objetosc',tytul:'Objętość przygotowań',liczby:[L('Razem',km(o.metry),'km'),L('Treningi',String(o.treningow))],wykres:slupkiTyg(tygodnie(o.dni))},
    {id:'dlugie',tytul:'Najdłuższe treningi',liczby:[L('Najdłuższy',km(Math.max(...o.dni.map(d=>d.metry??0))),'km')],wykres:{rodzaj:'linia',opis:'km',x:tygodnie(o.dni).map(w=>dzienKrotko(w.od)),serie:[{nazwa:'Najdłuższy trening tygodnia',wartosci:tygodnie(o.dni).map(w=>w.najdluzszy?w.najdluzszy/1000:null)}]}},
    regularnosc(o)]:[null]},
  forma:{nazwa:'Rozwój formy',potrzebuje:'okres i sprawdziany',ekrany:({okres:o,sprawdziany})=>[
    sprawdziany?.length>=2?{id:'sprawdziany',tytul:'Ten sam dystans, kolejne próby',liczby:[L('Pierwsza próba',zegar(sprawdziany[0].czas)),L('Ostatnia',zegar(sprawdziany.at(-1).czas)),L('Różnica',(sprawdziany.at(-1).czas<=sprawdziany[0].czas?'−':'+')+zegar(Math.abs(sprawdziany.at(-1).czas-sprawdziany[0].czas)))],wykres:{rodzaj:'linia',opis:'min',odwrotnie:true,x:sprawdziany.map(s=>dzienKrotko(s.data)),serie:[{nazwa:'Czas na '+sprawdziany[0].dystans,wartosci:sprawdziany.map(s=>s.czas/60)}]}}:null,
    {id:'objetosc',tytul:'Objętość tydzień po tygodniu',liczby:[L('Razem',km(o.metry),'km')],wykres:slupkiTyg(tygodnie(o.dni))},
    {id:'czas',tytul:'Czas w ruchu',liczby:[L('Razem',zegar(o.sekundy))],wykres:slupkiTyg(tygodnie(o.dni),'sekundy')},regularnosc(o)]},
  bieg:{nazwa:'Analiza biegu',potrzebuje:'prezentacja biegu',ekrany:({bieg:b})=>{
    const pl=id=>b.plansze.find(p=>p.id===id),f=(p,miara)=>p?.fakty.find(x=>x.miara===miara),liczba=(p,miara,nazwa,fmt,j='')=>{const x=f(p,miara);return x?L(nazwa,fmt(x.wartosc),j,x.kompletnosc.stan==='częściowe'?'z '+ile(x.kompletnosc.pokrycie*100)+'% biegu':null):null}
    const pod=pl('podsumowanie'),te=pl('tempo'),tt=pl('tetno'),tr=pl('teren'),nj=pl('najlepsze'),iw=pl('interwaly'),wi=pl('wiarygodnosc')
    return [pod&&{id:'podsumowanie',tytul:b.nazwa??'Ten bieg',liczby:[liczba(pod,'dystans','Dystans',v=>ile(v/1000,2),'km'),liczba(pod,'czasRuchu','Czas ruchu',zegar),liczba(pod,'tempoSrednie','Tempo',zegar,'/km')].filter(Boolean),wykres:null},
      te?.kilometry?.length>=2?{id:'tempo',tytul:'Tempo kilometr po kilometrze',liczby:[liczba(te,'tempoSrednie','Średnie',zegar,'/km'),liczba(te,'tempoSkorygowane','Na płaskim',zegar,'/km')].filter(Boolean),wykres:{rodzaj:'slupek',opis:'min/km',odwrotnie:true,czas:true,x:te.kilometry.map(k=>String(k.nr)),serie:[{nazwa:'Tempo',wartosci:te.kilometry.map(k=>k.niepelny?null:k.tempo/60)}]}}:null,
      iw?.powtorzenia?.length>=2?{id:'interwaly',tytul:'Powtórzenia',liczby:[L('Liczba',String(iw.powtorzenia.length)),L('Najszybsze',zegar(Math.min(...iw.powtorzenia.map(p=>p.tempo))),'/km')],wykres:{rodzaj:'slupek',opis:'min/km',odwrotnie:true,czas:true,x:iw.powtorzenia.map(p=>String(p.nr)),serie:[{nazwa:'Tempo powtórzenia',wartosci:iw.powtorzenia.map(p=>p.tempo/60)}]}}:null,
      tt?{id:'tetno',tytul:'Tętno',liczby:[liczba(tt,'tetnoSrednie','Średnie',v=>ile(v),'ud./min'),liczba(tt,'tetnoMaks','Najwyższe',v=>ile(v),'ud./min')].filter(Boolean),wykres:tt.strefy?.[0]?{rodzaj:'slupek',opis:'min',x:tt.strefy[0].sekundy.map((_,i)=>'strefa '+(i+1)),serie:[{nazwa:'Czas w strefie',wartosci:tt.strefy[0].sekundy.map(s=>s/60)}]}:null}:null,
      tr&&f(tr,'podejscia')?.wartosc>0?{id:'teren',tytul:'Teren',liczby:[liczba(tr,'podejscia','Podejścia',v=>ile(v),'m'),liczba(tr,'zejscia','Zejścia',v=>ile(v),'m'),liczba(tr,'wysokoscMaks','Najwyżej',v=>ile(v),'m n.p.m.')].filter(Boolean),wykres:null}:null,
      nj?.odcinki?.length?{id:'najlepsze',tytul:'Najlepsze odcinki',liczby:nj.odcinki.slice(0,4).map(o=>L(o.metry>=1000?ile(o.metry/1000,o.metry%1000?1:0)+' km':o.metry+' m',zegar(o.czas))),wykres:null}:null,
      wi&&(wi.postoje?.length||wi.luki?.length)?{id:'wiarygodnosc',tytul:'Na ile ufać tym liczbom',liczby:[liczba(wi,'polozenie','Ślad GPS',v=>ile(v),'% czasu'),L('Postoje',String(wi.postoje.length)),L('Luki w śladzie',String(wi.luki.filter(x=>x.rodzaj!=='ukryte').length))].filter(Boolean),wykres:null}:null]}},
  sezon:{nazwa:'Podsumowanie sezonu',potrzebuje:'okres',ekrany:({okres:o,rekordy})=>{
    const mies=new Map;for(const d of o.dni){const k=d.data.slice(0,7),m=mies.get(k)??{metry:0,treningow:0};m.metry+=d.metry??0;m.treningow+=d.metry>0?1:0;mies.set(k,m)}
    const M=[...mies],naj=M.reduce((x,y)=>y[1].metry>x[1].metry?y:x),NAZWY=['sty','lut','mar','kwi','maj','cze','lip','sie','wrz','paź','lis','gru']
    return [ekranOkresu('suma','Sezon w liczbach',o,null),{id:'miesiace',tytul:'Miesiąc po miesiącu',liczby:[L('Najmocniejszy',NAZWY[Number(naj[0].slice(5))-1]),L('W nim',km(naj[1].metry),'km')],wykres:{rodzaj:'slupek',opis:'km',x:M.map(([k])=>NAZWY[Number(k.slice(5))-1]),serie:[{nazwa:'Dystans w miesiącu',wartosci:M.map(([,v])=>v.metry?v.metry/1000:null)}]}},
      regularnosc(o),rekordy?.length?{id:'rekordy',tytul:'Rekordy sezonu',liczby:rekordy.slice(0,4).map(r=>L(r.dystans,zegar(r.czas),'',r.data?dzienKrotko(r.data):null)),wykres:null}:null,
      {id:'dlugie',tytul:'Najdłuższy dzień',liczby:[L('Dystans',km(Math.max(...o.dni.map(d=>d.metry??0))),'km'),L('Dni w ruchu',o.dni.filter(d=>d.metry>0).length+' z '+o.dni.length)],wykres:null}]}}
}
// Gotowa prezentacja: 3–6 ekranów. Gdy danych starcza na mniej niż trzy, mówi to wprost zamiast dopychać pustymi planszami.
export function zbuduj(rodzaj,dane,{komentarze={}}={}){
  const P=PREZENTACJE[rodzaj]
  if(!P)throw Error('Nie znam takiej prezentacji.')
  let wszystkie
  try{wszystkie=P.ekrany(dane)}catch{wszystkie=[]}
  const ekrany=wszystkie.filter(e=>e&&e.liczby.length).slice(0,6).map(e=>({...e,komentarz:typeof komentarze[e.id]==='string'&&komentarze[e.id].trim()?komentarze[e.id].trim().slice(0,280):null}))
  return {wersja:WERSJA,rodzaj,nazwa:P.nazwa,stan:ekrany.length>=3?'gotowa':'za mało danych',...(ekrany.length>=3?{}:{powod:'Ta prezentacja potrzebuje: '+P.potrzebuje+'. Z tych danych powstały '+ekrany.length+' ekrany z co najmniej trzech.'}),ekrany,brakuje:wszystkie.length-wszystkie.filter(Boolean).length}
}

// ── Obraz ──
const el=(p,t,tekst='',klasa='')=>{const x=document.createElement(t);if(tekst)x.textContent=tekst;if(klasa)x.className=klasa;p.append(x);return x}
// Pokaz: jeden ekran naraz, strzałki, kropki, klawiatura i przesunięcie palcem. Wykres rysuje wspólny wykres One (signature.mjs), podany z zewnątrz.
export function pokaz(host,pr,{wykres,kolor='var(--ds-mark)'}={}){
  host.classList.add('ss-pokaz');host.replaceChildren()
  if(pr.stan!=='gotowa'){el(host,'p',pr.powod,'ss-brak').setAttribute('role','status');return {idz(){},nr:()=>0}}
  const scena=el(host,'div','','ss-scena'),pasek=el(host,'div','','ss-pasek'),wstecz=el(pasek,'button','‹'),kropki=el(pasek,'div','','ss-kropki'),dalej=el(pasek,'button','›')
  scena.tabIndex=0;scena.setAttribute('role','group');scena.setAttribute('aria-roledescription','prezentacja');scena.setAttribute('aria-label',pr.nazwa)
  wstecz.type=dalej.type='button';wstecz.setAttribute('aria-label','Poprzedni ekran');dalej.setAttribute('aria-label','Następny ekran')
  let nr=0
  const rysuj=()=>{
    const e=pr.ekrany[nr]
    scena.replaceChildren()
    const s=el(scena,'section','','ss-ekran');s.setAttribute('aria-label','Ekran '+(nr+1)+' z '+pr.ekrany.length+': '+e.tytul)
    el(s,'p',pr.nazwa+' · '+(nr+1)+'/'+pr.ekrany.length,'ss-nad');el(s,'h3',e.tytul)
    const l=el(s,'div','','ss-liczby')
    for(const x of e.liczby){const k=el(l,'div','','ss-liczba');el(k,'span',x.nazwa);const w=el(k,'strong',x.wartosc);if(x.jednostka)el(w,'span',' '+x.jednostka,'ss-jedn');if(x.uwaga)el(k,'em',x.uwaga)}
    if(e.wykres&&wykres){
      const fmt=v=>e.wykres.czas?Math.floor(v)+':'+String(Math.round(v%1*60)).padStart(2,'0'):v.toLocaleString('pl-PL',{maximumFractionDigits:1})
      wykres(el(s,'div','','ss-wykres'),{tytul:e.wykres.serie[0].nazwa,opis:e.wykres.opis,x:e.wykres.x,etykieta:i=>e.wykres.x[i],krotko:i=>e.wykres.x[i],serie:e.wykres.serie.map(q=>({...q,kolor,rodzaj:e.wykres.rodzaj})),wartosc:v=>fmt(v)+' '+e.wykres.opis,osY:fmt,wysokosc:190,odZera:e.wykres.rodzaj==='slupek'&&!e.wykres.odwrotnie,odwrotnie:!!e.wykres.odwrotnie})
    }
    const k=el(s,'blockquote','','ss-komentarz'+(e.komentarz?'':' ss-pusty'));el(k,'span','Wiesław');el(k,'p',e.komentarz??'Miejsce na komentarz Wiesława do tego ekranu.')
    kropki.replaceChildren();for(const [i] of pr.ekrany.entries()){const b=el(kropki,'button','');b.type='button';b.setAttribute('aria-label','Ekran '+(i+1));b.setAttribute('aria-current',i===nr);b.onclick=()=>idz(i)}
    wstecz.disabled=nr===0;dalej.disabled=nr===pr.ekrany.length-1
  }
  const idz=i=>{nr=Math.max(0,Math.min(pr.ekrany.length-1,i));rysuj()}
  wstecz.onclick=()=>idz(nr-1);dalej.onclick=()=>idz(nr+1)
  scena.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();idz(nr+1)}if(e.key==='ArrowLeft'){e.preventDefault();idz(nr-1)}})
  let x0=null
  scena.addEventListener('pointerdown',e=>{x0=e.clientX});scena.addEventListener('pointerup',e=>{if(x0!==null&&Math.abs(e.clientX-x0)>50)idz(nr+(e.clientX<x0?1:-1));x0=null})
  rysuj()
  return {idz,nr:()=>nr}
}
