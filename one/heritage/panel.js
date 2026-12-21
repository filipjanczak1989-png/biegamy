const $=s=>document.querySelector(s)
const ekran=$('#widok'),status=$('[role=status]'),nav=$('nav')
let token='',stan,zakladka='Tablica',filtr='Wszystkie',autor='',zajety=false
function el(typ,napis='',klasa=''){
  const e=document.createElement(typ)
  e.textContent=napis
  e.className=klasa
  return e
}
function guzik(nazwa,fn,klasa=''){
  const b=el('button',nazwa,klasa)
  b.type='button'
  b.onclick=fn
  return b
}
function pole(rodzic,nazwa,wartosc,opcje,tag='input'){
  const l=el('label',nazwa)
  const p=el(opcje?'select':tag)
  for(const [id,opis] of Object.entries(opcje??{}))p.add(new Option(opis,id))
  p.value=wartosc
  l.append(p)
  rodzic.append(l)
  return p
}
function obraz(src,klasa=''){
  const img=el('img','',klasa)
  img.src=src
  img.alt=''
  return img
}
function rzad(...dzieci){
  const r=el('div','','rzad')
  r.append(...dzieci)
  return r
}
function karta(root,nazwa){
  const a=el('article')
  a.append(el('h3',nazwa))
  root.append(a)
  return a
}
const data=t=>new Date(t).toLocaleString('pl-PL',{timeZone:'Europe/Warsaw'})
const widoki={publiczny:'Publiczny',znajomi:'Znajomi',prywatny:'Prywatny'}
const imie=id=>stan.osoby.find(o=>o.id===id)?.nazwa??'Profil niedostępny'
async function api(q){
  const r=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json',Authorization:token},body:JSON.stringify(q)})
  if(r.status===401){wyczysc();throw Error('Kod lub sesja wygasły. Poproś o nowy kod.')}
  if(r.status===429)throw Error('Osiągnięto dzienny limit. Wróć jutro.')
  if(!r.ok)throw Error(r.status===409?'Dane się zmieniły. Odśwież widok.':'Brak dostępu lub nieprawidłowe dane. Sprawdź pola i uprawnienia.')
  return r.json()
}
function wyczysc(){
  token=''
  stan=null
  zakladka='Tablica'
  autor=''
  filtr='Wszystkie'
  ekran.replaceChildren()
  nav.replaceChildren()
  $('#wejscie').hidden=false
  $('#wyjdz').hidden=true
}
async function zadanie(fn){
  if(zajety)return
  zajety=true
  status.textContent='Wczytywanie…'
  ekran.ariaBusy='true'
  try{await fn();status.textContent=''}
  catch(e){status.textContent=e instanceof TypeError?'Brak połączenia. Spróbuj ponownie.':e.message}
  finally{zajety=false;ekran.ariaBusy='false'}
}
function akcja(nazwa,typ,id,dane=()=>({}),klasa=''){
  let proba
  return guzik(nazwa,()=>zadanie(async()=>{
    const q={typ,id,...dane()}
    const podpis=JSON.stringify(q)
    if(proba?.podpis!==podpis)proba={podpis,klucz:crypto.randomUUID()}
    stan=await api({...q,klucz:proba.klucz})
    await rysuj()
  }),klasa)
}
function przejdz(nazwa,kto=''){
  return zadanie(async()=>{
    stan=await api({typ:'stan'})
    zakladka=nazwa
    autor=kto
    await rysuj()
  })
}
function zgloszenie(root,id,komentarz){
  if(!stan.mozePisac)return
  const w=el('details')
  w.append(el('summary','Zgłoś'))
  const powod=pole(w,'Powód','spam',{spam:'Spam',obraza:'Obraza',nieodpowiednie:'Nieodpowiednie',prywatnosc:'Prywatność',inne:'Inne'})
  w.append(akcja('Wyślij zgłoszenie','zglos',id,()=>({komentarz,powod:powod.value})))
  root.append(w)
}
function tablica(){
  if(autor){
    ekran.append(el('h2','Historia • '+imie(autor)),guzik('Wróć do tablicy',()=>przejdz('Tablica')))
  }else{
    const a=karta(ekran,'Co u Ciebie, '+imie(stan.kto)+'?')
    if(!stan.mozePisac)a.append(el('p','Pierwszy trening od 1 km odblokuje pisanie.'))
    else{
    const tresc=pole(a,'Nowy wpis','',null,'textarea')
    const widok=pole(a,'Widoczność','znajomi',widoki)
    a.append(akcja('Opublikuj','post',null,()=>({tresc:tresc.value,widok:widok.value}),'glowny'))
    }
    ekran.append(rzad(...['Wszystkie','Obserwowani','Moje'].map(x=>guzik(x,()=>{
      filtr=x;przejdz('Tablica')
    },filtr===x?'glowny':''))))
  }
  const lista=stan.wpisy.filter(p=>autor?p.autor===autor:filtr==='Wszystkie'||(filtr==='Moje'?p.autor===stan.kto:stan.osoby.some(o=>o.id===p.autor&&o.obserwuje)))
  if(!lista.length)ekran.append(obraz('/assets/ui/spolecznosc/pusty-obserwowani.webp','pusty'),el('p','Nie ma jeszcze widocznych wpisów.'))
  for(const p of lista){
    const a=karta(ekran,imie(p.autor))
    a.append(el('small',data(p.kiedy)+' · '+widoki[p.widok]),el('p',p.tresc))
    if(p.autor===stan.kto)a.append(rzad(akcja('Cofnij udostępnienie','cofnij',p.id),akcja('Usuń wpis','usun',p.id)))
    else zgloszenie(a,p.id)
    if(p.ukryty)a.append(el('p','Wpis ukryty po zgłoszeniach.'))
    for(const k of p.komentarze){
      const w=el('div','','komentarz')
      w.append(el('strong',imie(k.autor)),el('p',k.tresc))
      if(k.ukryty)w.append(el('p','Komentarz ukryty po zgłoszeniach.'))
      if(k.autor!==stan.kto)zgloszenie(w,p.id,k.id)
      if(k.autor===stan.kto||p.autor===stan.kto)w.append(akcja('Usuń komentarz','usunKomentarz',p.id,()=>({komentarz:k.id})))
      a.append(w)
    }
    if(!stan.mozePisac||p.ukryty)continue
    const komentarz=pole(a,'Komentarz','')
    a.append(akcja('Dodaj komentarz','komentarz',p.id,()=>({tresc:komentarz.value})))
  }
}
function osoby(){
  const ja=stan.osoby.find(o=>o.id===stan.kto)
  const a=karta(ekran,'Mój profil')
  const nazwa=pole(a,'Nazwa',ja.nazwa)
  const widok=pole(a,'Widoczność profilu',ja.widok,widoki)
  a.append(akcja('Zapisz profil','profil',null,()=>({nazwa:nazwa.value,widok:widok.value}),'glowny'))
  for(const o of stan.osoby.filter(o=>o!==ja)){
    const k=karta(ekran,o.nazwa)
    const b=(n,t)=>akcja(n,t,o.id)
    k.append(el('p',[o.znajomy?'Znajomi':'',o.obserwujeMnie?'Obserwuje Cię':''].filter(Boolean).join(' · ')))
    const r=rzad(guzik('Historia',()=>przejdz('Tablica',o.id)),o.obserwuje?b('Przestań obserwować','przestan'):b('Obserwuj','obserwuj'))
    if(o.otrzymane)r.append(b('Przyjmij','akceptuj'),b('Odrzuć','rozlacz'))
    else if(o.znajomy||o.wyslane)r.append(b(o.znajomy?'Usuń ze znajomych':'Cofnij zaproszenie','rozlacz'))
    else r.append(b('Zaproś','zapros'))
    r.append(b('Zablokuj','blok'))
    k.append(r)
  }
  for(const id of stan.blokady)ekran.append(akcja('Odblokuj '+id,'odblokuj',id))
}
const tryby={km:'Kilometry',count:'Liczba biegów',pace_5k:'Tempo od 5 km (s/km)'}
function pojedynki(){
  const a=karta(ekran,'Nowy pojedynek')
  const lista=stan.osoby.filter(o=>o.id!==stan.kto)
  if(lista.length){
    const osoba=pole(a,'Rywal',lista[0].id,Object.fromEntries(lista.map(o=>[o.id,o.nazwa])))
    const tryb=pole(a,'Konkurencja','km',tryby),dni=pole(a,'Dni (3–60)',7)
    a.append(akcja('Wyzwij','pojedynek',null,()=>({id:osoba.value,tryb:tryb.value,dni:Number(dni.value)})))
  }else a.append(el('p','Brak dostępnych rywali.'))
  for(const d of stan.pojedynki){
    const k=karta(ekran,imie(d.od)+' × '+imie(d.do))
    k.append(el('p',tryby[d.tryb]+' · '+d.dni+' dni · '+d.stan))
    if(d.stan==='oczekuje'){
      if(d.od===stan.kto)k.append(akcja('Anuluj','anuluj',d.id))
      else k.append(rzad(akcja('Przyjmij','przyjmij',d.id),akcja('Odrzuć','odrzuc',d.id)))
    }
    if(d.stan==='trwa')k.append(akcja('Przelicz wynik','przelicz',d.id))
    if(d.a!=null)k.append(el('p',d.a+' / '+d.b))
    if(d.stan==='koniec')k.append(el('strong',d.wygrana?'Wygrywa '+imie(d.wygrana==='autor'?d.od:d.do):'Remis'))
  }
}
function cele({cele:c}){
  const a=karta(ekran,'Twój tydzień')
  const m=pole(a,'Dystans (km)',stan.cele?stan.cele.metry/1000:10)
  const s=pole(a,'Czas biegu (min)',stan.cele?stan.cele.sekundy/60:60)
  const d=pole(a,'Dni z biegiem',stan.cele?.dni??3)
  a.append(akcja('Zapisz cele','cele',null,()=>({metry:Number(m.value)*1000,sekundy:Number(s.value)*60,dni:Number(d.value)}),'glowny'))
  if(c.dystans)a.append(el('p',c.dystans.suma/1000+' km · '+c.dystans.procent+'% celu\n'+
    (c.czas?c.czas.wynik/60+' / '+c.czas.cel/60+' min':'Brak pełnego czasu')+' · '+c.regularnosc.wynik+' / '+c.regularnosc.cel+' dni'))
  for(const [tytul,lista] of [['Ten tydzień',c.tydzien],['Ten miesiąc',c.miesiac]]){
    ekran.append(el('h2',tytul))
    for(const ch of lista){
      const k=karta(ekran,ch.title),p=el('progress')
      p.max=100
      p.value=ch.procent
      p.setAttribute('aria-label',ch.title)
      k.append(el('p',ch.desc+' · '+ch.wynik+' / '+ch.target+' '+ch.unit),p)
    }
  }
}
function odznaki({katalog,historia,spelnione}){
  const zdobyte=new Map(historia.map(b=>[b.id,b.czas]))
  ekran.append(el('h2','Historia przyznań • '+historia.length))
  const grid=el('div','','siatka')
  ekran.append(grid)
  for(const b of katalog.sort((a,b)=>(zdobyte.get(b.id)??0)-(zdobyte.get(a.id)??0))){
    const a=karta(grid,b.name)
    if(b.plik){
      const img=obraz('/'+b.plik)
      img.width=b.lokalna?88:56
      a.append(img)
    }
    a.append(el('small',b.cat+(b.poziom?' · poziom '+b.poziom:'')),el('p',b.desc))
    if(zdobyte.has(b.id)){
      a.append(el('strong','Przyznano '+data(zdobyte.get(b.id))))
      a.append(el('p',spelnione.includes(b.id)?'Warunek spełniony teraz':'W historii · bez aktualnego potwierdzenia'))
    }
    else if(b.regula==='okno')a.append(el('strong','Archiwum'))
  }
}
function miasto({mikolajki,wyzwania,przyklady}){
  ekran.append(el('h2','Miasto Dobra'),el('p','Archiwum · bez zapisów, zbiórek i danych uczestników.'))
  karta(ekran,'Dla Fabianka').append(el('p','Cel akcji · 12 500 km'))
  karta(ekran,mikolajki.nazwa).append(el('p',mikolajki.dystanse+' · zapisy zamknięte'))
  const a=karta(ekran,'#100kmDlaKasi')
  for(const w of wyzwania)a.append(el('p',(w.id.startsWith('razem')?'Razem':'Dla Kasi')+' · '+w.km+' km · '+w.od+' – '+w.koniec))
  ekran.append(el('h2','Przykładowe ulice'),el('p','Przykłady z oryginalnego Miasta Dobra. Te kilometry nie zasilają żadnej akcji.'))
  const grid=el('div','','siatka')
  ekran.append(grid)
  const pliki={bieg:'brama-start-meta',szkolna:'szkola',urodzinowa:'domek-urodzinowy',sloneczna:'ulica-zbudowana'}
  for(const u of przyklady){
    const k=karta(grid,u.nazwa)
    const pasek=el('progress')
    pasek.max=u.cel
    pasek.value=u.km
    pasek.setAttribute('aria-label',u.nazwa)
    k.append(obraz('/assets/miasto/'+pliki[u.id]+'.webp','pusty'),el('small','Poziom '+u.poziom),
      el('p',u.forma),pasek,el('p',u.km+' / '+u.cel+' km'))
  }
}
const strony={Tablica:tablica,Profile:osoby,Pojedynki:pojedynki,Cele:cele,Odznaki:odznaki,Akcje:miasto}
async function rysuj(){
  $('#wejscie').hidden=true
  $('#wyjdz').hidden=false
  nav.replaceChildren()
  for(const n of Object.keys(strony)){
    const b=guzik(n,()=>przejdz(n))
    if(n===zakladka)b.setAttribute('aria-current','true')
    nav.append(b)
  }
  nav.append(guzik('Odśwież',()=>przejdz(zakladka,autor)))
  ekran.replaceChildren()
  const sport=['Cele','Odznaki'].includes(zakladka)?await api({typ:'sport'}):null
  strony[zakladka](zakladka==='Akcje'?await api({typ:'akcje'}):sport)
}
$('#login').onsubmit=e=>{
  e.preventDefault()
  const q=Object.fromEntries(new FormData(e.target))
  e.target.elements.kod.value=''
  zadanie(async()=>{
    token=(await api({typ:'wejdz',...q})).token
    stan=await api({typ:'stan'})
    await rysuj()
  })
}
$('#wyjdz').onclick=()=>zadanie(async()=>{try{await api({typ:'wyjdz'})}finally{wyczysc()}})
$('#logo').onclick=async()=>{
  if(!token)return
  const teraz=token
  try{
    const r=await api({typ:'logo'})
    if(r.odkryto&&teraz===token)status.textContent='Easter Egg odblokowany!'
  }catch{if(teraz===token)status.textContent='Nie udało się sprawdzić odznaki.'}
}
