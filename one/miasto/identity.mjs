import {zapytaj} from '../pytanie.mjs'
import {el,btn,wybor,ileTreningow,ileDni,aktywneDni} from './pracownia.mjs'
import {obraz} from './medal.mjs'
import {zbierz,licz,km,czas,dzien,motywy,dystanse,wynik} from './album.mjs'
const t=(p,x)=>el(p,'p',x),box=(p,c='blok')=>el(p,'div','','bi-'+c),h=(p,x)=>el(p,'h3',x)
const pole=(p,n,v='',max=96)=>{const a=el(el(p,'label',n),'input');a.maxLength=max;a.value=v;return a}
const check=(p,n,v=false)=>{const a=el(p,'label','','bi-check'),c=el(a,'input');c.type='checkbox';c.checked=v;a.append(n);return c}
const zdjecie=(p,src,alt='')=>{const a=el(p,'img');a.alt=alt;a.loading='lazy';a.src=src;return a}
const podpis=a=>a.data+' · '+a.typ+(a.metry? ' · '+km(a.metry):'')+(a.sekundy?' · '+czas(a.sekundy):'')
const zrodlo=a=>a.demo?'Archiwum próbne':a.zrodlo==='recznie'?'One · wpis ręczny':a.zrodlo?'One · import':''
const nazwy={alias:'Pseudonim',nazwisko:'Nazwisko',opis:'O mnie',motto:'Motto',dyscyplina:'Dyscyplina',klub:'Klub',miasto:'Miasto',cel:'Cel',trener:'Trener',wyzwanie:'Wyzwanie',duma:'Moja duma',ulubione:'Wspomnienie'}
const miejsca={'Poznań':[16.9,52.4],'Kraków':[19.94,50.06],'Warszawa':[21.01,52.23],'Berlin':[13.4,52.5],'Praga':[14.43,50.07],'Lizbona':[-9.14,38.72],'Tokio':[139.7,35.68],'Boston':[-71.06,42.36]}
const sekcje=['Liczby','Medale','Osobiste','Chwile','Rekordy']
const widoki=['Identity','Athlete Signature','My Journey','Performance DNA']
const barwy=['#ff843d','#52e5c4','#f4bd52','#bbabff']
const obrazy=['day','ruch','tor','world']
const sortuj=(m)=>[...m].sort((a,b)=>b[1]-a[1])
// Złącz wyłącznie progi jednej jednoznacznej aktywności. Nie łącz po dacie.
export function polaczProgi(aktywnosci,lista){
 const zrodla=new Map(),grupy=new Map(),wynik=[]
 for(const w of aktywnosci)zrodla.set(w.utc,zrodla.has(w.utc)?null:w)
 for(const w of lista){
  const b=zrodla.get(w.utc)
  if(w.rodzaj!=='Kamień milowy'||!b||!Number.isFinite(w.utc)||b.typ!==w.typ){
   wynik.push(w);continue
  }
  if(!grupy.has(w.utc)){
   const grupa={...w,progi:[]}
   grupy.set(w.utc,grupa);wynik.push(grupa)
  }
  grupy.get(w.utc).progi.push(w.nazwa)
 }
 return wynik
}
// Każda data przyznania pozostaje dostępna w grupie. Bez zmiany listy źródłowej.
export function kolekcja(lista){
 const grupy=new Map()
 for(const w of lista){
  if(!grupy.has(w.b.id))grupy.set(w.b.id,{...w,daty:[]})
  grupy.get(w.b.id).daty.push(w.h.czas)
 }
 return [...grupy.values()]
}
export async function otworz({scena,pas,api,port,idz}){
 scena.replaceChildren()
 const root=el(scena,'section','','bi'),head=box(root,'head')
 el(head,'strong','Moja sportowa historia')
 const prosto=scena.closest('main')?.pf
 if(!prosto)btn(head,'Wróć',()=>{root.remove();pas.scrollIntoView()})
 const info=el(root,'p');info.setAttribute('role','status')
 const mobil=box(root,'mobile'),nav=box(root,'nav'),main=box(root,'main')
 let d,p,m,sport,plan,widok=0,nr=0,foty={},wyborMobilny
 const blad=e=>{info.textContent=e.message==='403'?'Profil prywatny jest dostępny tylko na uprawnionym koncie zawodnika. Sprawdź rolę i klub.':e.message==='409'?'Zmiana w drugiej sesji. Otwórz profil ponownie.':'Nie ukończono działania. Sprawdź dane i dostęp.';info.scrollIntoView()}
 const akcja=(a,n,f)=>btn(a,n,async e=>{
  const b=e.currentTarget;b.disabled=true
  try{info.textContent='';await f()}catch(e){blad(e)}finally{b.disabled=false}
 })
 const pobierz=async()=>{
  d=await port({op:'id-czytaj'});p=d.profil
  const opcja=async(typ,q={})=>{
   try{return await api(typ,q)}catch(e){if(['401','409'].includes(e.message))throw e;return null}
  }
  const [analiza,starty,trendy]=await Promise.all([opcja('rekordyOsoby'),opcja('mojeStarty'),opcja('trendy',{skala:'miesiac'})])
  d.starty=starty?.starty.filter(w=>w.stan==='ukończony'&&w.dzien<=starty.dzis)??[]
  d.trendy=trendy?.okresy??[]
  sport=await api('heritage',{typ:'sport'})
  plan=await port({op:'plan'})
  m=zbierz(d,sport,analiza)
 }
 const foto=async slot=>'data:image/jpeg;base64,'+(await port({op:'id-foto',slot})).jpeg
 async function zdjecia(){
  foty={}
  for(const slot of ['tlo','portret'])if(d.foto.includes(slot))foty[slot]=await foto(slot)
 }
 async function zapisz(op,q={},cel=nr){
  await port({op,wersja:d.wersja,...q})
  await pobierz();await zdjecia();render(cel)
 }
 const zapiszProfil=(cel=nr)=>zapisz('id-zapisz',{profil:p},cel)
 function obrazek(a,slot){
  if(d.foto.includes(slot))akcja(a,'Pokaż zdjęcie',async()=>zdjecie(a,await foto(slot),'Prywatna fotografia'))
  const s=el(a,'details');el(s,'summary',slot==='tlo'?'Zdjęcie w tle':slot==='portret'?'Portret':'Zdjęcie wspomnienia')
  const f=pole(s,'Próbny JPEG do 1 MB');f.type='file';f.accept='image/jpeg'
  akcja(s,'Zapisz zdjęcie',async()=>{
   const plik=f.files[0]
   if(!plik||plik.type!=='image/jpeg'||plik.size>1048576)throw Error()
   const bitmap=await createImageBitmap(plik)
   if(bitmap.width*bitmap.height>12e6){bitmap.close();throw Error()}
   const skala=Math.min(1,640/Math.max(bitmap.width,bitmap.height))
   const c=document.createElement('canvas');c.width=bitmap.width*skala;c.height=bitmap.height*skala
   c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);bitmap.close()
   const z=c.toDataURL('image/jpeg',.72).split(',')[1].match(/.{1,2800}/g)
   if(z.length>32)throw Error()
   let id
   for(const [nr,czesc] of z.entries())id=(await port({op:'id-obraz',wersja:d.wersja,slot,nr,id,czesc,koniec:nr===z.length-1})).id
   await pobierz();await zdjecia();render()
  })
  if(d.foto.includes(slot))akcja(s,'Usuń zdjęcie',()=>zapisz('id-obraz',{slot,usun:true}))
 }
 const wybrane=()=>{const l=(p.sciana||'').split(',');return [...m.medale].sort((a,b)=>(l.includes(a.b.id)?l.indexOf(a.b.id):999)-(l.includes(b.b.id)?l.indexOf(b.b.id):999))}
 function liczby(a,l=m.lista){
  const z=licz(l),r=box(a,'stats')
  for(const [k,v] of [['Dystans',z.m&&km(z.m)],['Treningi',z.ile],['Aktywne dni',z.dni.size],['Godziny',z.s&&(Math.round(z.s/360)/10).toLocaleString('pl-PL')],['Starty',z.starty],['Medale One',l===m.lista&&m.medale.length],['Lata z wpisami',l===m.lista&&m.lata.length]]){
   if(v){const c=box(r,'stat');el(c,'b',v);el(c,'small',k)}
  }
  if(!z.ile)t(a,'Każda historia ma swój początek. Dodaj trening do dziennika.')
 }
 function medal(a,{h:b,b:w,daty}){
  const s=box(a,'medal');zdjecie(s,obraz(w),w.name);el(s,'strong',w.name);if(daty?.length>1){
   const d=el(s,'details')
   el(d,'summary','Przyznano × '+daty.length)
   for(const kiedy of daty)el(d,'small',dzien(kiedy))
  }else el(s,'small',dzien(b.czas))
  return s
 }
 function wykres(a,l){
  if(!l.length)return
  const max=Math.max(...l.map(x=>x[1]),1)
  for(const [n,v] of l){const r=box(a,'bar');el(r,'span',n+' · '+km(v));el(r,'i').style.width=v/max*100+'%'}
 }
 function profil(a,tryb=widok){
  const o=box(a,'hero');o.style.setProperty('--ac',barwy[p.akcent]||barwy[0])
  o.style.backgroundImage='linear-gradient(90deg,#09131eee,#09131e44),linear-gradient(0deg,#08111ef5,transparent 90%),url("'+(foty.tlo||'/design3/media/'+(p.okladka!=null&&obrazy[p.okladka]||'tor')+'.webp')+'")'
  el(o,'small','BM   /   '+d.nr+'    •    '+(p.dyscyplina||'Sport'))
  if(foty.portret)zdjecie(o,foty.portret,'Portret').className='bi-avatar'
  el(o,'h2',[(p.alias||'Moja historia')+' '+(p.nazwisko||''),p.alias||'Zawodnik','Lata z wpisami · '+m.lata.length,m.total.m?km(m.total.m):p.dyscyplina][tryb])
  el(o,'strong',tryb===2?'Droga od '+(m.lista[0]?.data||'dziś'):tryb===3?p.alias:p.motto||[p.klub,p.miasto].filter(Boolean).join(' · ')||'Od pierwszego kroku')
  if(m.lista.length)el(o,'p',m.lista[0].data+'   —   '+m.lista.at(-1).data+'   /   zapisana historia')
  if(prosto&&tryb===0&&scena.closest('.pf-view')?.querySelector('h1.pm-profil')){
   // W profilu osobistym zdjęcie i nazwa są już w nagłówku.
   o.className='bi-podpis'
   o.style.removeProperty('background-image')
   o.querySelector('img')?.remove()
   o.querySelector('h2')?.remove()
  }
  if(tryb===1){const w=wybrane()[0];if(w)medal(a,w);rekordy(a,true);return}
  if(tryb===2){for(const x of razemZTreningu(m.chwile).slice(0,8))wpis(a,x);return}
  if(tryb===3){dna(a);return}
  for(const n of (p.uklad??sekcje.join(',')).split(',')){
   if(n==='Liczby')liczby(a)
   if(n==='Osobiste'){
    const dane=Object.keys(nazwy).filter(k=>!['alias','nazwisko','dyscyplina','motto'].includes(k)&&p[k])
    if(dane.length){const b=box(a);for(const k of dane)t(b,nazwy[k]+' · '+p[k])}
   }
   if(n==='Medale'&&m.medale.length){
    h(a,'Moje podium');const r=box(a,'grid')
    for(const w of kolekcja(wybrane()).slice(0,3))medal(r,w)
    t(a,'Ostatnie przyznanie · '+[...m.medale].sort((a,b)=>b.h.czas-a.h.czas)[0].b.name)
   }
   if(n==='Chwile'&&m.chwile.length){h(a,'Pamiętam');for(const w of razemZTreningu([...m.chwile.filter(w=>w.id&&d.wpisy.some(x=>x.id===w.id)),...m.chwile.filter(w=>!w.id||!d.wpisy.some(x=>x.id===w.id))]).slice(0,3))wpis(a,w)}
   if(n==='Rekordy'&&m.rekordy.length)rekordy(a,true)
  }
 }
 function edytuj(a){
  const grid=box(a,'edit'),lewa=box(grid),pr=box(grid,'preview')
  const pokaz=()=>{pr.replaceChildren();profil(pr,0)}
  h(lewa,'Po Twojemu')
  t(lewa,'Tylko dane fikcyjne. Zapis profilu wyłącza starą wizytówkę.')
  for(const [k,n] of Object.entries(nazwy)){const f=pole(lewa,n,p[k],k==='alias'?28:90);f.oninput=()=>{p[k]=f.value;pokaz()}}
  for(const [k,n,l] of [['akcent','Kolor',['Pomarańcz','Mięta','Złoto','Fiolet']],['okladka','Okładka',['Świt','Ruch','Bieżnia','Świat']]]){
   const f=wybor(lewa,n,l,+p[k]||0);f.onchange=()=>{p[k]=String(f.selectedIndex);pokaz()}
  }
  const sek=box(lewa,'order')
  function kolejnosc(){
   sek.replaceChildren()
   const l=(p.uklad??sekcje.join(',')).split(',').filter(Boolean)
   for(const n of [...l,...sekcje.filter(x=>!l.includes(x))]){
    const r=box(sek,'row'),i=l.indexOf(n),c=check(r,n,i>=0)
    const zmien=z=>{p.uklad=z.join(',');kolejnosc();pokaz()}
    c.onchange=()=>zmien(c.checked?[...l,n]:l.filter(x=>x!==n))
    if(i>0)btn(r,'↑',()=>{l.splice(i,1);l.splice(i-1,0,n);zmien(l)}).ariaLabel='Przenieś wyżej '+n
   }
  }
  kolejnosc()
  btn(lewa,'Przywróć układ',()=>{delete p.uklad;kolejnosc();pokaz()})
  akcja(lewa,'Zapisz profil',()=>zapiszProfil(0)).className='bi-primary'
  btn(lewa,'Zobacz podgląd',()=>pr.scrollIntoView())
  t(lewa,'Zdjęcia zapisujesz oddzielnie. Najpierw zapisz zmiany tekstu.')
  for(const slot of ['portret','tlo'])obrazek(lewa,slot)
  pokaz()
 }
 function rekordy(a,krotko=false){
  h(a,'Rekordy One')
  for(const w of m.rekordy){
   const b=w.zyciowy,r=box(a)
   el(r,'small',w.klucz+(p.rekord===w.klucz?'  ★':''))
   el(r,'b',wynik(b))
   t(r,[b.dzien||'Brak daty',w.opis,b.nazwa].filter(Boolean).join(' · '))
   if(w.poprzedni)t(r,'Poprzedni rekord · '+wynik(w.poprzedni)+' / '+w.poprzedni.dzien)
   if(!krotko){
    const l=el(r,'details');el(l,'summary','Progresja i sezony')
    for(const z of w.progresja)t(l,z.dzien+' · '+wynik(z))
    for(const z of w.sezony)t(l,z.sezon+' · '+wynik(z.wynik))
    akcja(r,'Wyróżnij '+w.klucz,()=>{p.rekord=w.klucz;return zapiszProfil()})
   }
  }
  if(!m.rekordy.length)t(a,'Gdy analiza One potwierdzi wynik, pojawi się tutaj.')
  if(!krotko&&!m.lista.length)btn(a,'Otwórz dziennik treningów',()=>idz('Dziennik treningów'))
  if(!krotko){
   t(a,'Źródło · Analiza One. Klasy zawodów, treningu, bieżni i World są rozdzielone. One nie weryfikuje atestu trasy.')
   const s=el(a,'details');el(s,'summary','Dystanse bez wyniku lub bez obliczeń');t(s,dystanse.filter(x=>!m.rekordy.some(w=>w.dystans===x)).join(' • '))
   btn(a,'Przejdź do analizy',()=>idz('Forma i analiza'))
  }
 }
 function dna(a){
  h(a,'Sportowe DNA');liczby(a)
  if(!m.lista.length)return
  const z=m.total
  t(a,'Dziennik One i oznaczone archiwum próbne · '+m.lista[0].data+' – '+m.lista.at(-1).data+'. Minimum jeden wpis. Liczymy tylko dostępne dni i czasy. Luki w historii są możliwe.')
  h(a,'Kilometry według dyscyplin');wykres(a,[...z.typy].filter(x=>x[1]))
  for(const [typ,v] of z.typy)if(!v)t(a,typ+' · bez dystansu')
  const top=sortuj(m.miesiace.map(k=>[k,licz(m.okresy.get(k)).dni.size]))[0]
  t(a,'Najwięcej aktywnych dni w miesiącu · '+top[1]+' ('+top[0]+', przy remisie ostatni miesiąc).')
  if(z.m>=42195)t(a,'Przeliczenie dystansu · '+Math.floor(z.m/42195)+' pełnych długości maratonu. To nie liczba ukończonych zawodów.')
  h(a,'Ostatnie miesiące z wpisami');wykres(a,m.miesiace.slice(0,8).map(k=>[k,licz(m.okresy.get(k)).m]))
  if(d.trendy.length){
   h(a,'Miesiące według One')
   t(a,'Tylko dziennik One • biegi w dostępnych miesiącach. Trwający okres jest niepełny.')
   wykres(a,d.trendy.filter(w=>w.bieg.ile).slice(-12).map(w=>[w.od.slice(0,7),w.bieg.metry]))
  }
  if(d.starty.length)t(a,'Ukończone starty w One · '+d.starty.length+' • osobny rejestr, bez doliczania dystansu')
  for(const u of plan.ulice.filter(x=>x.moj))t(a,u.d.nazwa+' · mój wkład '+km(u.wklad))
  btn(a,'Miasto Dobra',()=>idz('Miasto Dobra'))
 }
 const razemZTreningu=lista=>polaczProgi(m.lista,lista)
 function wpis(a,x){
  const b=box(a,'entry');el(b,'small',x.data+'  /  '+x.rodzaj)
  if(x.progi?.length>1){
   el(b,'strong',x.typ+' · osiągnięcia z jednego treningu')
   const lista=el(b,'ul','','bi-progi')
   for(const nazwa of x.progi)el(lista,'li',nazwa)
  }else el(b,'strong',x.nazwa)
  t(b,[x.metry?km(x.metry):'',x.sekundy?czas(x.sekundy):'',x.opis,zrodlo(x)].filter(Boolean).join('  ·  '))
  if(x.id&&d.wpisy.some(w=>w.id===x.id)){
   obrazek(b,x.id)
   akcja(b,'Usuń wspomnienie',async()=>{if(await zapytaj('Usunąć wspomnienie ze zdjęciem?'))return zapisz('id-usun',{id:x.id})})
  }
 }
 function dodaj(a,medal=false){
  const s=el(a,'details');el(s,'summary',medal?'Dodaj fizyczny medal':'Dodaj wspomnienie')
  const n=pole(s,medal?'Nazwa zawodów':'Tytuł'),data=pole(s,'Data',document.documentElement.dataset.soul);data.type='date'
  const typ=wybor(s,'Rodzaj',['Wspomnienie','Fizyczny medal','Klub','Trener','Podium','Rekord','Wyzwanie','Wirtualne','Notatka roku'],medal?1:0)
  const sport=wybor(s,'Sport',['Bieg','Rower','Siła','Pływanie','Inne'])
  const opis=pole(s,'Opis i wynik · wpis ręczny','',180),miejsce=wybor(s,'Miejsce',['Bez miejsca',...Object.keys(miejsca)])
  akcja(s,'Zapisz wspomnienie',()=>zapisz('id-dodaj',{nazwa:n.value,data:data.value,typ:typ.value,sport:sport.value,opis:opis.value,miejsce:miejsce.selectedIndex?miejsce.value:''},3))
 }
 function os(a){
  h(a,'Moja droga');dodaj(a)
  const filtry=box(a,'grid')
  const f=['data','typ','rodzaj'].map((k,i)=>wybor(filtry,['Rok','Sport','Wydarzenie'][i],['Wszystkie',...new Set(m.os.map(x=>i?x[k]:x.data.slice(0,4)))]))
  const lista=box(a,'list')
  function rysuj(j=0){
   const l=razemZTreningu(m.os.filter(x=>f.every((s,i)=>!s.selectedIndex||s.value===[x.data.slice(0,4),x.typ,x.rodzaj][i])))
   lista.replaceChildren();t(lista,l.length?(j+1)+'–'+Math.min(j+16,l.length)+' / '+l.length:'Brak wydarzeń w tym wyborze.')
   for(const x of l.slice(j,j+16))wpis(lista,x)
   if(j)btn(lista,'Wstecz',()=>{rysuj(j-16);lista.scrollIntoView()})
   if(j+16<l.length)btn(lista,'Dalej',()=>{rysuj(j+16);lista.scrollIntoView()})
  }
  f.forEach(s=>s.onchange=()=>rysuj());rysuj()
 }
 function mapa(a){
  h(a,'Atlas wspomnień')
  akcja(a,p.mapa==='off'?'Włącz mapę':'Wyłącz mapę',()=>{p.mapa=p.mapa==='off'?'on':'off';return zapiszProfil()})
  if(p.mapa==='off')return
  t(a,'Prywatny schemat miast · bez GPS, tras i połączeń z usługami mapowymi.')
  const region=wybor(a,'Obszar',['Polska','Europa','Świat'],2),typ=wybor(a,'Pokaż',['Wszystko','Zawody','Wspomnienia'])
  const r=box(a,'map'),opis=box(a,'list')
  function pokaz(){
   r.replaceChildren();opis.replaceChildren()
   const [x0,x1,y0,y1]=[[13,25,48,55],[-14,35,34,60],[-120,170,22,66]][region.selectedIndex]
   const miasta=new Map()
   const c=el(r,'canvas');c.width=980;c.height=340;c.ariaLabel='Schemat orientacyjny • bez tras'
   const ctx=c.getContext('2d')
   const ksztalty=[
    ['14.2,54 16,54.3 18,54.9 19,54.4 23,54.3 24,52.8 23.4,52 24,50.7 22.7,49 20,49.5 18,50 16.9,50.3 15,51 14.2,53'],
    ['-9,37 -9,43 -1,44 -5,48 4,51 9,55 10,58 5,60 16,68 40,68 40,43 29,42 27,39 23,37 19,41 14,45 17,39 11,43 5,43 0,38','-7,50 -5,57 -3,59 1,51','-11,51 -9,55 -6,54 -6,52'],
    ['-168,68 -140,71 -85,70 -50,48 -75,41 -83,25 -97,19 -84,10 -95,12 -118,30 -129,54','-81,9 -49,5 -38,-9 -69,-55 -79,-15','-9,36 0,48 10,55 20,71 76,70 162,64 139,44 120,23 108,15 94,24 78,6 61,27 52,15 39,24 32,41 15,39 7,44','-16,16 -7,35 11,37 32,31 49,11 24,-35 12,-15 8,5','129,32 137,35 144,44 139,35']
   ]
   ctx.fillStyle='#78bbaf59';ctx.strokeStyle='#98d1c5';ctx.lineWidth=1.6
   for(const line of ksztalty[region.selectedIndex]){
    ctx.beginPath()
    for(const pt of line.split(' ')){const [x,y]=pt.split(',').map(Number);ctx.lineTo(980*(.10+.8*(x-x0)/(x1-x0)),340*(.1+.8*(y1-y)/(y1-y0)))}
    ctx.closePath();ctx.fill();ctx.stroke()
   }
   for(const x of m.os){
    if(!Object.hasOwn(miejsca,x.miejsce)||x.rodzaj==='Kamień milowy'||(typ.selectedIndex===1&&!x.start)||(typ.selectedIndex===2&&x.start))continue
    const [lon,lat]=miejsca[x.miejsce]
    if(lon<x0||lon>x1||lat<y0||lat>y1)continue
    const j=region.selectedIndex===2&&lon>0&&lon<30?'Europa Środkowa':region.selectedIndex===1&&lon>10?'Europa Środkowa':x.miejsce
    if(!miasta.has(j))miasta.set(j,{lon,lat,l:[]})
    miasta.get(j).l.push(x)
   }
   for(const [j,{lon,lat,l}] of miasta){
    const show=()=>{opis.replaceChildren();h(opis,j+' / '+l.length);for(const x of l.slice(0,20))t(opis,x.data+' · '+x.miejsce+' · '+x.nazwa)}
    const b=btn(r,l.length,show);b.ariaLabel=l.length+" • "+j;b.title=j
    b.style.left=(10+80*(lon-x0)/(x1-x0))+'%';b.style.top=(10+80*(y1-lat)/(y1-y0))+'%'
    if(!opis.childElementCount)show()
   }
   if(!miasta.size)t(opis,'Brak zapisanych miejsc. Dodaj wspomnienie na osi czasu.')
  }
  region.onchange=typ.onchange=pokaz;pokaz()
 }
 function sciana(a){
  h(a,'Ściana chwały')
  if(m.medale.length)t(a,'Wybieraj kolejno medale na podium. Ostatnio przypięty jest pierwszy. Zapis wyłącza wizytówkę.')
  const l=kolekcja(wybrane()),g=box(a,'grid')
  l.forEach((w,i)=>{
   const b=medal(g,w)
   akcja(b,i===0?'★ Ulubiony':'Na początek',()=>{p.sciana=[w,...l.filter(x=>x!==w)].slice(0,12).map(x=>x.b.id).join(',');return zapiszProfil()})
  })
  if(!l.length)t(a,'Tu pojawią się przyznane medale BiegaMy. W gablocie sprawdzisz warunki zdobycia pierwszego medalu.')
  btn(a,'Pełna gablota',()=>idz('Odznaki'))
  h(a,'Medale fizyczne · własne wpisy');dodaj(a,true)
  for(const x of m.os.filter(x=>x.rodzaj==='Fizyczny medal'))wpis(a,x)
  h(a,'Wirtualne · własne wpisy')
  for(const x of m.os.filter(x=>x.rodzaj==='Wirtualne'))wpis(a,x)
 }
 function razem(a){
  h(a,'Biegamy razem')
  if(!d.para){t(a,'Wspólna próba jest dostępna na kontach Filipa i Kasi.');return}
  t(a,d.spotkanie+' · Filip × Kasia. Potwierdzasz jeden wspólny bieg i udostępnienie drugiej osobie pseudonimu próby oraz dystansu 20 km. Bez GPS, zdjęć i wpływu na sumę ulic.')
  if(d.razem){
   const b=box(a);el(b,'b',km(d.razem.reduce((n,x)=>n+x.metry,0)))
   for(const w of d.razem)t(b,w.nazwa+'  /  '+km(w.metry))
  }else if(d.zgoda)t(a,'Czekamy na obie zgody i potwierdzone wpisy.')
  akcja(a,d.zgoda?'Wycofaj i rozłącz':'Potwierdzam udział i zakres',()=>zapisz('id-razem',{tak:!d.zgoda}))
  akcja(a,'Odśwież zgody',async()=>{await pobierz();render()})
 }
 function porownaj(a){
  h(a,'Wczoraj i dziś')
  const s=wybor(a,'Zakres',['Lata','Miesiące','Dwa treningi','Dwa starty']),r=box(a,'grid')
  function pokaz(){
   r.replaceChildren()
   const i=s.selectedIndex,l=[m.lata,m.miesiace,m.lista.slice(-500).reverse(),m.lista.filter(x=>x.start).reverse()][i]
   if(l.length<2){t(r,'Do zestawienia potrzeba dwóch zapisów.');return}
   if(i===2)t(r,'Wybór spośród ostatnich 500 wpisów.')
   for(const j of [1,0]){
    const b=box(r),c=wybor(b,j?'Wcześniej':'Później',i<2?l:l.map(podpis),j),v=box(b,'list')
    c.onchange=()=>{
     v.replaceChildren()
     const k=l[c.selectedIndex],dane=i<2?m.okresy.get(k):[k]
     liczby(v,dane);wykres(v,[...licz(dane).typy])
     if(i>1)t(v,zrodlo(k))
    };c.onchange()
   }
  }
  s.onchange=pokaz;pokaz();t(a,'Porównuj podobne dystanse i zakresy dat. Mniejsza objętość bywa częścią planu.')
 }
 function wizytowka(a){
  h(a,'Kto to widzi?')
  t(a,'Profil prywatny. Osoba z kodem widzi tylko zatwierdzone pola. To samo ograniczenie dotyczy znajomego i trenera.')
  const s=wybor(a,'Podgląd',['Ja','Znajomy','Trener','Osoba z zewnątrz'],3)
  const r=box(a),pokaz=async()=>{
   r.replaceChildren()
   if(!s.selectedIndex){profil(r);return}
   const x=await port({op:'id-widok'})
   for(const [k,v] of Object.entries(x))t(r,nazwy[k]+' · '+v)
   if(!Object.keys(x).length)t(r,'Wizytówka wyłączona')
  }
  s.onchange=()=>pokaz().catch(blad);pokaz().catch(blad)
  if(d.dorosly){
   const pola=['alias','dyscyplina','motto','klub','cel'].filter(k=>p[k]).map(k=>[k,check(a,nazwy[k]+' · '+p[k],d.widoczne.includes(k))])
   akcja(a,'Udostępnij wybrane w próbie',()=>zapisz('id-pokaz',{pola:pola.filter(x=>x[1].checked).map(x=>x[0])}))
   if(d.kod){
    pole(a,'Kod do odwołania',d.kod).readOnly=true
    akcja(a,'Wyłącz wizytówkę',()=>zapisz('id-pokaz',{pola:[]}))
   }
  }else t(a,'Udostępnianie zablokowane dla tego profilu.')
  const kod=pole(a,'Kod innej wizytówki')
  akcja(a,'Otwórz kod',async()=>{
   r.replaceChildren()
   if(!kod.value)return
   const x=await port({op:'id-widok',kod:kod.value})
   for(const [k,v] of Object.entries(x))t(r,nazwy[k]+' · '+v)
   r.scrollIntoView()
  })
 }
 function wieslaw(a){
  h(a,'Zapytaj Wiesława')
  zdjecie(a,'/media/czeslaw.webp','Wiesław').className='bi-avatar'
  t(a,'Wiesław zna dane udostępnione mu w One. Próbne archiwum i prywatne wspomnienia pozostają poza rozmową.')
  const s=wybor(a,'Pytanie',['Jak zmieniłem się przez ostatni rok?','Kiedy przebiegłem pierwsze 10 kilometrów?','Jaki był mój najlepszy sezon?','Kiedy ostatnio poprawiłem życiówkę?','Ile kilometrów przebiegłem?','Ile razy startowałem w zawodach?','Jak wyglądał mój pierwszy półmaraton?','Co najbardziej poprawiłem?','Ile kilometrów zrobiliśmy razem?','Który medal zdobyłem jako pierwszy?','Jaki był mój wkład w Ulicę Fabianka?','Pokaż mi mój sportowy rok.'])
  const r=box(a)
  akcja(a,'Zapytaj',async()=>{
   const w=await api('czeslaw',{tekst:s.value,miejsce:'ogolne',powierzchnia:'one',tylkoRozmowa:true})
   r.textContent=w.tresc||'Brak odpowiedzi w tej próbie.'
  })
  btn(a,'Otwórz rozmowę',()=>idz('Wiesław'))
 }
 const wyniki=()=>m.rekordy.filter(x=>!p.rekord||x.klucz===p.rekord).map(x=>x.klucz+' · '+wynik(x.zyciowy)+' · '+x.opis)
 const tekst=(c,v,x,y,w,font,kolor)=>{c.fillStyle=kolor;c.font=font;c.fillText(v,x,y,w)}
 function plik(c,n){
  c.toBlob(b=>{if(!b)return;const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='BiegaMy-'+n+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)})
 }
 function karta(a,rok){
  const z=rok?licz(m.okresy.get(rok)):m.total
  const grid=box(a,'card'),pola=box(grid),ramka=box(grid,'frame')
  const s=wybor(pola,'Styl',motywy.map(x=>x[0]),+p.styl||0)
  akcja(pola,'Zapamiętaj styl',()=>{p.styl=String(s.selectedIndex);return zapiszProfil()})
  el(pola,'small','Zmiana zapisanego stylu wyłącza wizytówkę.')
  const w=wybrane()[0],dane=[
   ['Nazwa',p.alias],['Sport',p.dyscyplina],['Numer',d.nr],['Medal',!rok&&w?.b.name],
   ['Wynik',z.m?km(z.m):ileTreningow(z.ile)],['Wyróżniony wynik',!rok&&wyniki()[0]],['Cel',!rok&&p.cel],['Klub',p.klub],
   ['Przyznanie',!rok&&w&&dzien(w.h.czas)],['Portret',foty.portret],['Treningi',ileTreningow(z.ile)+' • '+ileDni(z.dni.size)]]
  const polaK=dane.map(([n,v])=>v?check(pola,n):null)
  t(pola,'Zaznacz dane do podglądu i eksportu. Obie strony mają osobny plik.')
  const c=el(ramka,'canvas');c.width=1080;c.height=rok?1920:1440;c.setAttribute('role','img')
  let tyl=false,rew=0
  async function rysuj(){
   const wersja=++rew
   const [n,bg,ac,fg]=motywy[s.selectedIndex],ctx=c.getContext('2d'),H=c.height
   const l=dane.map((x,i)=>polaK[i]?.checked?x[1]:'')
   c.ariaLabel=[n,tyl?'Rewers':'Awers',...l.filter((v,i)=>i!==9&&v)].join(' · ')
   ctx.fillStyle=bg;ctx.fillRect(0,0,1080,H)
   const light=ctx.createLinearGradient(0,0,1080,H);light.addColorStop(0,'#ffffff2c');light.addColorStop(.52,'#ffffff00');light.addColorStop(1,'#00000023');ctx.fillStyle=light;ctx.fillRect(0,0,1080,H)
   ctx.save();ctx.translate(730,540);ctx.rotate(-.64);ctx.strokeStyle=ac;ctx.globalAlpha=.32
   for(let j=0;j<20;j++){ctx.beginPath();ctx.roundRect(-520-j*17,-180-j*17,1320+34*j,430+34*j,215+j*17);ctx.lineWidth=4;ctx.stroke()}
   ctx.restore()
   const napis=(v,y,size=54,x=72,width=936,color=fg)=>tekst(ctx,v,x,y,width,'italic 900 '+size+'px Arial, sans-serif',color)
   napis('BiegaMy',126,77);napis(rok||'ONE',124,40,822,175,ac)
   ctx.fillStyle=ac;ctx.fillRect(72,167,936,7)
   napis(l[2]?'BM  /  '+l[2]:n.toUpperCase(),242,36)
   if(!tyl){
    const img=new Image();img.src=l[9]||'/design3/media/'+(obrazy[p.okladka]||'tor')+'.webp'
    await img.decode();if(nieaktualna())return
    ctx.save();ctx.beginPath();ctx.moveTo(72,300);ctx.lineTo(1008,300);ctx.lineTo(1008,H-655);ctx.lineTo(72,H-490);ctx.closePath();ctx.clip()
    const f=Math.max(936/img.width,(H-790)/img.height)
    ctx.drawImage(img,540-img.width*f/2,300+(H-790-img.height*f)/2,img.width*f,img.height*f);ctx.restore()
    if(l[2]){
     ctx.fillStyle=ac
     for(const [j,z] of [...d.nr].entries()){
      const x=765+j*29,y=H-525
      ctx.fillRect(x,y-parseInt(z,16)*4,17,14+parseInt(z,16)*4)
     }
    }
    napis(l[1]||'ATHLETE   /   '+(rok||'01'),H-384,43,72,920,ac)
    napis((l[0]||'Moja droga').toUpperCase(),H-221,145)
    napis(l[3]||l[4]||l[10]||'BIEGAMY  /  IDENTITY',H-79,45)
   }else{
    napis(l[4]||'Moja historia',480,136)
    ;[l[10],l[5],l[3],l[8],l[6],l[7]].filter(Boolean).forEach((v,i)=>napis(v,625+i*116,53))
    napis('BIEGAMY    /    '+n,H-78,42)
   }
   pobierzBtn.disabled=false
   function nieaktualna(){return wersja!==rew}
  }
  const zmien=()=>{pobierzBtn.disabled=true;c.getContext('2d').clearRect(0,0,c.width,c.height);rysuj().catch(blad)}
  btn(ramka,'Obróć',()=>{tyl=!tyl;zmien()})
  btn(ramka,'Powiększ',()=>{
   if(pobierzBtn.disabled)return
   const dialog=el(root,'dialog');btn(dialog,'Zamknij',()=>dialog.close());zdjecie(dialog,c.toDataURL(),'Powiększona karta');dialog.onclose=()=>dialog.remove();dialog.showModal()
  })
  const pobierzBtn=btn(ramka,'Pobierz PNG',()=>plik(c,tyl?'rewers':'awers'))
  pola.onchange=zmien;zmien()
 }
 function cv(a,rok){
  const menu=box(a),s=wybor(menu,'Format',rok?['Kronika '+rok]:['CV sportowe','Portfolio','Wizytówka klubu'])
  const l=rok?m.okresy.get(rok):m.lista,z=licz(l)
  const pola=[...Object.entries(nazwy).map(([k,n])=>[n,p[k]]),
   ['Historia',l.length&&l[0].data+' – '+l.at(-1).data],
   ['Aktywność',l.length&&[z.n?km(z.m):'',ileTreningow(z.ile),aktywneDni(z.dni.size)].filter(Boolean).join(' • ')],
   ['Rekordy One',!rok&&wyniki().join(' / ')],
   ['Medale One',kolekcja(wybrane().filter(x=>!rok||dzien(x.h.czas).startsWith(rok))).slice(0,3).map(x=>x.b.name).join(' • ')],
   ['Ukończone starty One',d.starty.filter(x=>!rok||x.dzien.startsWith(rok)).slice(-3).map(x=>[x.nazwa,x.dzien,x.wynik?czas(x.wynik):'bez czasu'].join(' • ')).join(' / ')],
   ['Starty próbne',l.filter(x=>x.start).slice(-3).map(podpis).join(' • ')],
   ['Portret',foty.portret],['Okładka',foty.tlo]]
  for(const x of d.wpisy.filter(x=>!rok||x.data.startsWith(rok)))pola.push([x.typ+' · '+x.data,x.nazwa+' — '+x.opis])
  const opcje=box(menu,'grid'),f=pola.map(([n,v])=>v?check(opcje,n):null)
  t(menu,'Wydruk obejmuje tylko poniższy podgląd. Wybierz „Zapisz jako PDF” i wyłącz nagłówki przeglądarki.')
  const print=btn(menu,'Drukuj / PDF',()=>window.print()),kartka=box(a,'paper')
  menu.onchange=()=>{
   kartka.replaceChildren()
   el(kartka,'small','BIEGAMY    /    ONE     •     DANE PRÓBNE')
   el(kartka,'h2',s.value)
   let n=0
   for(const [i,[k,v]] of pola.entries())if(f[i]?.checked){
    const r=box(kartka,'line');el(r,'small',k)
    if(k==='Portret'||k==='Okładka')zdjecie(r,v,k)
    else t(r,v)
    n++
   }
   print.disabled=!n
   kartka.dataset.typ=s.selectedIndex
  };menu.onchange()
 }
 function rok(a){
  if(!m.lata.length){t(a,'Pierwszy wpis rozpocznie Twój album.');return}
  const wyborRoku=wybor(a,'Album',[...m.lata,...m.miesiace]),r=box(a,'list')
  function pokaz(){
   r.replaceChildren()
   const k=wyborRoku.value,l=m.okresy.get(k),z=licz(l)
   const o=box(r,'hero');o.style.backgroundImage='linear-gradient(90deg,#09131eee,#09131e44),url(/design3/media/day.webp)'
   el(o,'small','BIEGAMY   /   YEARBOOK');el(o,'h2',k);el(o,'strong',z.m?km(z.m):ileTreningow(z.ile))
   liczby(r,l)
   t(r,'Pierwszy wpis · '+podpis(l[0]))
   if(z.m){const [data,v]=sortuj(z.dni)[0];t(r,'Najwięcej kilometrów jednego dnia · '+data+' / '+km(v))}
   if(k.length===4)wykres(r,m.miesiace.filter(x=>x.startsWith(k)).reverse().map(x=>[x,licz(m.okresy.get(x)).m]))
   for(const x of razemZTreningu(m.os.filter(x=>x.data.startsWith(k)&&x.rodzaj!=='Trening')).slice(0,24))wpis(r,x)
   for(const n of ['Karta pionowa','Album PDF']){
    const s=el(r,'details');el(s,'summary',n)
    s.ontoggle=()=>{if(s.open&&s.childElementCount===1)(n==='Album PDF'?cv:karta)(s,k)}
   }
  }
  wyborRoku.onchange=pokaz;pokaz()
 }
 const strony=[
  ['Profil',a=>{
   const wyborWidoku=el(a,'details');el(wyborWidoku,'summary','Wariant profilu')
   const w=wybor(wyborWidoku,'Kierunek',widoki,widok),r=box(a,'list')
   w.onchange=()=>{widok=w.selectedIndex;r.replaceChildren();profil(r)}
   w.onchange()
  }],['Edytuj',edytuj],['Karta',karta],['Oś czasu',os],['Mapa',mapa],['Medale',sciana],['Rekordy',rekordy],['DNA',dna],['Porównaj',porownaj],['Album',rok],['CV',cv],['Razem',razem],['Widoczność',wizytowka],...(document.documentElement.hasAttribute('data-czeslaw')?[['Wiesław',wieslaw]]:[])]
 function render(i=nr){
  nr=i;p={...d.profil};wyborMobilny.selectedIndex=i
  info.textContent=''
  main.replaceChildren()
  if(!prosto)Array.from(nav.children).forEach((b,j)=>{if(b.tagName==='BUTTON')b.setAttribute('aria-pressed',j===i)})
  if(prosto){
   const naglowek=scena.closest('.pf-view')?.querySelector(':scope>h1')
   if(naglowek){
    naglowek.classList.add('pm-profil')
    naglowek.replaceChildren()
    const tlo=foty.tlo||(p.okladka!=null&&obrazy[p.okladka]?'/design3/media/'+obrazy[p.okladka]+'.webp':null)
    naglowek.style.backgroundImage=tlo?'linear-gradient(90deg,#090b10f7,#0b0c10bb 60%,#0b0c1044),url("'+tlo+'")':''
    el(naglowek,'small','Ja  /  '+(p.dyscyplina||'Sport'))
    el(naglowek,'span',[p.alias||'Moja historia',p.nazwisko].filter(Boolean).join(' '))
    if(foty.portret)zdjecie(naglowek,foty.portret,'')
    const z=m.total
    el(naglowek,'small',z.ile?[ileTreningow(z.ile),ileDni(z.dni.size),z.m?km(z.m):''].filter(Boolean).join(' · '):'Tu zaczyna się Twoja historia')
   }
  }
  strony[i][1](main)
  if(!prosto||i)root.scrollIntoView({block:'start'})
 }
 try{
  info.textContent='Otwieram historię…'
  await pobierz();await zdjecia()
  wyborMobilny=wybor(mobil,'Rozdział',strony.map(x=>x[0]))
  wyborMobilny.onchange=()=>render(wyborMobilny.selectedIndex)
  if(prosto){
    root.classList.add('bi-prosto')
    // Jeden wybór rozdziału udostępnia też edycję, album i widoczność.
    nav.append(mobil)
  }else for(const [i,[n]] of strony.entries())btn(nav,n,()=>render(i))
  el(root,'small',d.archiwum.length?'Dane przykładowe • One oraz archiwum do listopada 2026. Rekordy i medale tylko z One.':'Źródło wyników · Twój dziennik')
  render(0)
 }catch(e){blad(e)}
}
