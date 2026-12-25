// Interaktywna mapa obiektu i jej edytor. Stan stanowiska to zawsze kolor, znak i słowo.
import {klucz,dzisiaj,RODZAJE,nazwaZ,liczba} from './wspolny.mjs'

const NS='http://www.w3.org/2000/svg',M=40
export const ZNAK={wolne:'✓',zarezerwowane:'◷',uzywane:'▶',oczekuje:'…',awaria:'!',niedostepne:'–'}
const KROTKO={wolne:'Wolne',zarezerwowane:'Rezerwacja',uzywane:'W użyciu',oczekuje:'Oczekuje',awaria:'Awaria',niedostepne:'Wyłączone'}
const TYPY=[['strefa','Strefa'],['wejscie','Wejście'],['wyjscie','Wyjście'],['recepcja','Punkt recepcji'],['ekran','Ekran'],['serwis','Miejsce serwisowe']]
export const MIARY={predkosc:['Prędkość','km/h'],nachylenie:['Nachylenie','%'],dystans:['Dystans','m'],kadencja:['Kadencja','/min'],moc:['Moc','W'],opor:['Opór',''],kroki:['Kroki',''],powtorzenia:['Powtórzenia',''],ciezar:['Ciężar','kg'],kalorie:['Energia','kcal']}
const s=(p,t,a={},v)=>{const e=document.createElementNS(NS,t);for(const [k,w] of Object.entries(a))e.setAttribute(k,w);if(v!==undefined)e.textContent=v;p.append(e);return e}
const skroc=(t,n)=>t.length>n?t.slice(0,n-1)+'…':t
export const lokalizacja=(n,m,ekran)=>{
  const l=n.o.lokalizacje.filter(x=>!x.zamknieta),id=n.arg?.lokalizacja??l[0]?.id
  if(l.length>1)n.wybor(n.el(m,'div','','studio-pasek'),'Lokalizacja',l.map(x=>[x.id,x.nazwa]),id,v=>n.idz(ekran,{lokalizacja:v}))
  return id
}
function rysuj(p,plan,stany,{klik,wybrane,edycja}={}){
  const svg=s(p,'svg',{viewBox:'0 0 '+plan.szer*M+' '+plan.wys*M,class:'studio-plan'+(edycja?' edycja':''),role:'group','aria-label':'Mapa obiektu'})
  svg.style.minWidth=Math.max(560,plan.szer*30)+'px'
  plan.elementy.forEach((e,i)=>{
    const x=stany.get(e.cel),g=s(svg,'g',{class:'e '+e.typ+(x?' '+x.stan:'')+(wybrane===(edycja?i:e.cel)&&wybrane!==undefined?' wybrane':''),transform:`translate(${e.x*M} ${e.y*M})`}),w=e.w*M,h=e.h*M
    s(g,'rect',{width:w,height:h,rx:e.typ==='stanowisko'?8:e.typ==='sala'?14:6})
    if(e.typ==='stanowisko'){
      s(g,'rect',{class:'pas',width:w,height:7,rx:3})
      s(g,'circle',{class:'znak',cx:w/2,cy:h*.36,r:Math.min(12,h*.17)});s(g,'text',{class:'glif',x:w/2,y:h*.36+5,'text-anchor':'middle'},ZNAK[x?.stan]??'·')
      const [a,b]=/^(.*?)\s*(\d+)?$/.exec(e.nazwa??'').slice(1)
      s(g,'text',{x:w/2,y:h*.68,'text-anchor':'middle',class:'nazwa'},skroc(a,Math.floor(w/8))+(b?' '+b:''));s(g,'text',{x:w/2,y:h*.87,'text-anchor':'middle',class:'stan'},KROTKO[x?.stan]??'')
      if(x?.bezSygnalu)s(g,'text',{x:w-6,y:22,'text-anchor':'end',class:'uwaga'},'⚠')
    }else s(g,'text',{x:e.typ==='sala'||e.typ==='strefa'?14:w/2,y:e.typ==='sala'||e.typ==='strefa'?25:h/2+5,'text-anchor':e.typ==='sala'||e.typ==='strefa'?'start':'middle',class:'opis'},e.nazwa||nazwaZ(TYPY,e.typ))
    if(klik&&(edycja||e.typ==='stanowisko')){
      g.setAttribute('tabindex',0);g.setAttribute('role','button');g.setAttribute('aria-label',(e.nazwa||nazwaZ(TYPY,e.typ))+(x?', '+x.opis:''))
      g.dataset.cel=e.cel??''
      g.onclick=()=>klik(e,i,g);g.onkeydown=z=>{if(z.key==='Enter'||z.key===' '){z.preventDefault();klik(e,i,g)}}
    }
    if(edycja)edycja(g,e,i,svg)
  })
  return svg
}
export async function mapa(n,m){
  const lok=lokalizacja(n,m,'Mapa')
  if(!lok)return n.pusto(m,'Brak czynnej lokalizacji.')
  let d=await n.os('mapa',{lokalizacja:lok}),wybrane=n.arg?.stanowisko
  if(!d.stanowiska.length)return n.pusto(m,'Dodaj sale i stanowiska w zakładce Obiekt, a mapa ułoży się sama.')
  const leg=n.el(m,'ul','','studio-stany'),ramka=n.el(m,'div','','studio-ramka'),szcz=n.karta(m,'Wybierz stanowisko na mapie','studio-szczegoly'),lista=n.rozwin(m,'Pokaż jako listę')
  ramka.tabIndex=0;ramka.setAttribute('role','region');ramka.setAttribute('aria-label','Plan obiektu, przewijany')
  const pokaz=()=>{
    const x=d.stanowiska.find(q=>q.id===wybrane)
    if(!x)return
    szcz.replaceChildren();szcz.dataset.stan=x.stan
    n.el(szcz,'h2',x.nazwa)
    const st=n.el(szcz,'p','','studio-stan '+x.stan);n.el(st,'i',ZNAK[x.stan]);st.append(x.opis+(x.moje?' · Twoje':''))
    if(x.powod)n.el(szcz,'p',x.powod)
    if(x.ograniczone)n.el(szcz,'p','Działa z ograniczeniem. Szczegóły zna obsługa.')
    if(x.kto)n.el(szcz,'p',x.kto+(x.trening?x.trening.stan==='trwa'?' · trenuje':' · trening czeka':''))
    if(x.bezSygnalu)n.el(szcz,'p','Maszyna milczy, a trening trwa. Wynik zapisze się po powrocie sygnału albo zakończysz go ręcznie.','studio-ostrzezenie')
    if(x.nastepna)n.el(szcz,'p','Następna rezerwacja o '+x.nastepna)
    if(x.pomiar)n.miary(szcz,Object.entries(x.pomiar).map(([k,v])=>[MIARY[k]?.[0]??k,liczba(v)+' '+(MIARY[k]?.[1]??'')]))
    if(n.kim==='Z'&&['wolne','zarezerwowane'].includes(x.stan))n.guzik(szcz,'Zarezerwuj',()=>n.idz('Stanowiska',{stanowisko:x.id}),'glowny')
    if(x.trening&&'WMR'.includes(n.kim)){
      const wolne=d.stanowiska.filter(q=>q.stan==='wolne'&&q.id!==x.id)
      if(wolne.length)n.formularz(szcz,[{n:'stanowisko',e:'Przenieś trening na',t:'wybor',v:wolne.find(q=>q.rodzaj===x.rodzaj)?.id,o:wolne.map(q=>[q.id,q.nazwa])}],'Przenieś trening',async q=>{await n.os('przeniesTrening',{id:x.trening.id,...q});return n.odswiez('Trening przeszedł na drugie stanowisko razem z postępem.')},{klasa:''})
    }
    if('MRWASTZ'.includes(n.kim)&&x.stan!=='awaria'){const r=n.rozwin(szcz,'Zgłoś usterkę',n.arg?.usterka===x.id);n.formularz(r,[{n:'opis',e:'Co się dzieje',max:300},...(n.kim==='Z'||n.kim==='T'?[]:[{n:'wylacza',e:'Nie wolno z niego korzystać do naprawy',t:'tak'}])],'Zgłoś obsłudze',async(q,id)=>{await n.os('zglos',{klucz:id,stanowisko:x.id,...q});return n.odswiez('Zgłoszono. Dziękujemy!',{lokalizacja:lok,stanowisko:x.id})},{klasa:''})}
  }
  const narysuj=()=>{
    const m2=new Map(d.stanowiska.map(x=>[x.id,x]))
    leg.replaceChildren()
    for(const [id,nazwa] of Object.entries(d.stany)){const l=n.el(leg,'li','','studio-stan '+id);n.el(l,'i',ZNAK[id]);l.append(nazwa+' ');n.el(l,'b',String(d.stanowiska.filter(x=>x.stan===id).length))}
    const [x,y]=[ramka.scrollLeft,document.activeElement?.dataset?.cel]
    ramka.replaceChildren();rysuj(ramka,d.plan,m2,{wybrane,klik:e=>{wybrane=e.cel;narysuj();pokaz();if(innerWidth<900)szcz.scrollIntoView({block:'nearest'})}})
    ramka.scrollLeft=x
    if(y)ramka.querySelector('[data-cel="'+CSS.escape(y)+'"]')?.focus({preventScroll:true})
    for(const q of lista.querySelectorAll('.studio-tabela'))q.remove()
    n.tabela(lista,['Stanowisko','Rodzaj','Stan','Następna'],d.stanowiska.map(q=>[q.nazwa,nazwaZ(RODZAJE,q.rodzaj),ZNAK[q.stan]+' '+q.opis+(q.moje?' (Twoje)':''),q.nastepna??'—']),'Stanowiska')
  }
  narysuj();pokaz()
  n.co(5000,ramka,async()=>{const nowe=await n.os('mapa',{lokalizacja:lok});if(JSON.stringify(nowe)===JSON.stringify(d))return;d=nowe;narysuj();if(!szcz.contains(document.activeElement))pokaz()})
  if('WM'.includes(n.kim))n.guzik(n.el(m,'div','','studio-pasek'),d.zapisany?'Zmień układ mapy':'Dopasuj mapę do obiektu',()=>edytor(n,m,lok,d))
}
// Edytor: przeciąganie, strzałki albo liczby. Siatka co pół metra. Nic się nie zapisuje do czasu „Zapisz mapę”.
function edytor(n,m,lok,d){
  let plan=structuredClone(d.plan),w=null
  const stany=new Map(d.stanowiska.map(x=>[x.id,x]))
  m.replaceChildren();n.el(m,'h1','Układ mapy')
  n.el(m,'p','Przeciągnij element albo wybierz go i użyj strzałek. Siatka ma pół metra.')
  const p=n.el(m,'div','','studio-pasek'),ramka=n.el(m,'div','','studio-ramka'),k=n.karta(m,'')
  const g=(v,min,max)=>Math.min(max,Math.max(min,Math.round(v*2)/2))
  const przesun=(e,x,y)=>{e.x=g(x,0,plan.szer-e.w);e.y=g(y,0,plan.wys-e.h)}
  const rysunek=()=>{
    ramka.replaceChildren()
    rysuj(ramka,plan,stany,{wybrane:w,klik:(e,i)=>{if(w===i)return;w=i;rysunek();pola()},edycja:(grupa,e,i,svg)=>{
      grupa.onpointerdown=z=>{
        const skala=plan.szer/svg.getBoundingClientRect().width,x0=z.clientX,y0=z.clientY,[ex,ey]=[e.x,e.y]
        w=i;grupa.setPointerCapture(z.pointerId)
        grupa.onpointermove=q=>{przesun(e,ex+(q.clientX-x0)*skala,ey+(q.clientY-y0)*skala);grupa.setAttribute('transform',`translate(${e.x*M} ${e.y*M})`)}
        grupa.onpointerup=()=>{grupa.onpointermove=null;rysunek();pola()}
      }
      const dawny=grupa.onkeydown
      grupa.onkeydown=z=>{const r={ArrowLeft:[-.5,0],ArrowRight:[.5,0],ArrowUp:[0,-.5],ArrowDown:[0,.5]}[z.key];if(!r)return dawny(z);z.preventDefault();w=i;przesun(e,e.x+r[0],e.y+r[1]);rysunek();ramka.querySelectorAll('g[tabindex]')[i]?.focus()}
    }})
  }
  const pola=()=>{
    k.replaceChildren()
    const e=plan.elementy[w]
    if(!e){n.el(k,'p','Wybierz element na planie.');return}
    n.el(k,'h2',e.nazwa||nazwaZ(TYPY,e.typ))
    n.formularz(k,[...(e.cel?[]:[{n:'nazwa',e:'Nazwa',v:e.nazwa,max:40,puste:true}]),{n:'x',e:'Od lewej, m',t:'liczba',v:e.x,min:0,max:plan.szer},{n:'y',e:'Od góry, m',t:'liczba',v:e.y,min:0,max:plan.wys},{n:'w',e:'Szerokość, m',t:'liczba',v:e.w,min:.5,max:plan.szer},{n:'h',e:'Głębokość, m',t:'liczba',v:e.h,min:.5,max:plan.wys}],'Zastosuj',async q=>{Object.assign(e,{...q,w:g(q.w,.5,plan.szer),h:g(q.h,.5,plan.wys)});przesun(e,q.x,q.y);rysunek();pola();return 'Zmieniono. Zapisz mapę, gdy skończysz.'},{klasa:''})
    for(const i of k.querySelectorAll('input[type=number]'))i.step=.5
    if(!e.cel)n.guzik(k,'Usuń z planu',async()=>{plan.elementy.splice(w,1);w=null;rysunek();pola()})
  }
  n.guzik(p,'Zapisz mapę',async()=>{await n.os('zapiszMape',{lokalizacja:lok,szer:plan.szer,wys:plan.wys,elementy:plan.elementy.map(({nazwa,...e})=>e.cel?e:{...e,nazwa:nazwa??''}),wersja:d.wersja});await n.idz('Mapa',{lokalizacja:lok});return 'Zapisano mapę.'},'glowny')
  const typ=n.wybor(p,'Dodaj',TYPY,'strefa')
  n.guzik(p,'Dodaj element',async()=>{plan.elementy.push({typ:typ.value,x:1,y:1,w:3,h:2,nazwa:nazwaZ(TYPY,typ.value)});w=plan.elementy.length-1;rysunek();pola()})
  n.guzik(p,'Ułóż od nowa',async()=>{plan=await n.os('ulozMape',{lokalizacja:lok});w=null;rysunek();pola();return 'Ułożono automatycznie. Zapisz, jeśli pasuje.'})
  n.guzik(p,'Nie zapisuj',()=>n.idz('Mapa',{lokalizacja:lok}))
  n.formularz(n.rozwin(m,'Rozmiar planu'),[{n:'szer',e:'Szerokość obiektu, m',t:'liczba',v:plan.szer,min:4,max:200},{n:'wys',e:'Głębokość obiektu, m',t:'liczba',v:plan.wys,min:4,max:200}],'Zmień rozmiar',async q=>{if(plan.elementy.some(e=>e.x+e.w>q.szer||e.y+e.h>q.wys))return 'Najpierw przesuń elementy, które wypadłyby poza plan.';Object.assign(plan,q);rysunek();return 'Zmieniono rozmiar.'},{klasa:''})
  rysunek();pola()
}
