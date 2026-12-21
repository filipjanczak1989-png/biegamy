// Genesis Control Center. Każda operacja idzie przez rzeczywiste polecenia serwera:
// logowanie One (demo, zmien), trasę genesis i skrzynkę zdarzeń One.
const widok=document.getElementById('widok'),zakladki=document.getElementById('zakladki')
const komunikat=document.getElementById('komunikat'),kto=document.getElementById('kto')
let sesja=null,ja=null,aktywna='Konto'
const nazwyZakresow={plan:'Plan treningowy',treningi:'Treningi i raporty',tetno:'Tętno',odczucia:'Odczucia',zywienie:'Żywienie',wizyty:'Wizyty w studiu'}
const nazwyRol={zawodnik:'Zawodnik',trener:'Trener',wlasciciel:'Właściciel',pracownik:'Pracownik',administrator:'Administrator',klub:'Klub',operator:'Operator'}
const bledy={400:'Sprawdź wpisane dane.',401:'Sesja wygasła albo dostęp się zmienił. Zaloguj się ponownie.',403:'Brak uprawnień do tej operacji.',
  404:'Nie znaleziono.',409:'Stan zmienił się w międzyczasie albo operacja jest niedozwolona w tym stanie.',429:'Osiągnięto limit.'}

function el(rodzic,tag,tekst='',klasa=''){
  const e=document.createElement(tag)
  if(tekst)e.textContent=tekst
  if(klasa)e.className=klasa
  rodzic.append(e)
  return e
}
async function surowe(typ,q={},rewizja){
  const r=await fetch('/v1',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({typ,q,sesja,rewizja})})
  if(!r.ok)throw Object.assign(Error(bledy[r.status]??'Operacja nie powiodła się.'),{kod:r.status})
  return r.json()
}
async function api(typ,q={}){
  const k=sesja?await surowe('kontekst'):null
  return surowe(typ,q,k?.rewizja)
}
const gen=q=>api('genesis',q)
const klucz=()=>crypto.randomUUID()
function przycisk(rodzic,nazwa,fn,klasa=''){
  const b=el(rodzic,'button',nazwa,klasa)
  b.type='button'
  b.addEventListener('click',async()=>{
    b.disabled=true
    widok.setAttribute('aria-busy','true')
    komunikat.textContent=''
    try{
      const napis=await fn()
      await rysuj()
      if(typeof napis==='string')komunikat.textContent=napis
    }catch(e){
      komunikat.textContent=e.message
      if(e.kod===401){sesja=null;ja=null;await rysuj().catch(()=>{})}
    }finally{
      b.disabled=false
      widok.setAttribute('aria-busy','false')
    }
  })
  return b
}
function pole(rodzic,nazwa,wartosc=''){
  const l=el(rodzic,'label',nazwa),i=el(l,'input')
  i.value=wartosc
  return i
}
function wybor(rodzic,nazwa,opcje){
  const l=el(rodzic,'label',nazwa),s=el(l,'select')
  for(const [v,t] of opcje){const o=el(s,'option',t);o.value=v}
  return s
}
const kiedy=ms=>new Date(ms).toLocaleString('pl-PL',{timeZone:'Europe/Warsaw',dateStyle:'medium',timeStyle:'short'})

async function logowanie(){
  zakladki.replaceChildren()
  kto.textContent='Genesis Control Center'
  const s=el(widok,'section')
  el(s,'h2','Zaloguj się')
  const konta=await surowe('konta'),kod=await surowe('czyKod')
  const konto=wybor(s,'Konto',konta.map(k=>[k,k]))
  const haslo=kod?pole(s,'Kod jednorazowy'):null
  if(kod)el(s,'p','Kod wydaje operator w terminalu serwera. Jest ważny dwie minuty.','cichy')
  przycisk(s,'Wejdź',async()=>{
    sesja=await surowe('demo',{konto:konto.value,...(haslo?{kod:haslo.value.trim()}:{})})
  })
}
const sekcje={
  async Konto(){
    const s=el(widok,'section')
    el(s,'h2','Konto')
    el(s,'p','Identyfikator · '+ja.konto)
    const nazwa=pole(s,'Nazwa wyświetlana',ja.nazwa)
    przycisk(s,'Zapisz nazwę',async()=>{await gen({typ:'nazwa',nazwa:nazwa.value,klucz:klucz()});return 'Nazwa zapisana.'})
    const r=el(widok,'section')
    el(r,'h2','Aktywna rola')
    el(r,'p','Teraz · '+nazwyRol[ja.rola]+' w organizacji '+ja.organizacja)
    el(r,'p','Uprawnienia zależą wyłącznie od aktywnej roli. Druga rola tego samego konta ich nie dokłada.','cichy')
    for(const x of ja.role){
      const w=el(r,'div','','wiersz')
      el(w,'span',nazwyRol[x.rola]+' · '+x.org)
      if(x.org===ja.org&&x.rola===ja.rola)el(w,'span','aktywna','znak tak')
      else przycisk(w,'Przełącz',async()=>{sesja=await api('zmien',{org:x.org,rola:x.rola});return 'Przełączono rolę.'},'drugi')
    }
    przycisk(el(widok,'section'),'Wyloguj',async()=>{await api('wyjdz');sesja=null;ja=null},'drugi')
  },
  async Organizacje(){
    const s=el(widok,'section')
    el(s,'h2','Moje organizacje')
    for(const org of [...new Set(ja.role.map(r=>r.org))]){
      const w=el(s,'div','','wiersz')
      el(w,'span',org+' · '+ja.role.filter(r=>r.org===org).map(r=>nazwyRol[r.rola]).join(', '))
      if(org===ja.org)el(w,'span','aktywna','znak tak')
    }
    const n=el(widok,'section')
    el(n,'h2','Załóż własną organizację')
    el(n,'p','Zostajesz jej właścicielem. Właściciel nie widzi danych sportowych zawodników bez ich zgody.','cichy')
    const id=pole(n,'Identyfikator (małe litery, cyfry, myślnik)'),nazwa=pole(n,'Nazwa')
    const l=el(n,'label','Prowadzę też treningi w tej organizacji'),t=el(l,'input')
    t.type='checkbox'
    przycisk(n,'Załóż organizację',async()=>{
      await gen({typ:'zaloz',id:id.value.trim(),nazwa:nazwa.value,trener:t.checked,klucz:klucz()})
      return 'Organizacja założona. Studio One udostępni ją po ponownym uruchomieniu.'
    })
    const o=el(widok,'section')
    el(o,'h2','Odejście z organizacji '+ja.organizacja)
    el(o,'p','Tracisz wszystkie role w tej organizacji. Relacje trenerskie kończą się, a zgody są cofane. Historia pozostaje.','cichy')
    const potw=el(el(o,'label','Rozumiem skutki'),'input')
    potw.type='checkbox'
    const b=przycisk(o,'Odejdź z organizacji',async()=>{await gen({typ:'opusc',klucz:klucz()});sesja=null;ja=null;return 'Opuszczono organizację.'},'grozny')
    b.disabled=true
    potw.addEventListener('change',()=>{b.disabled=!potw.checked})
  },
  async Zgody(){
    const z=await gen({typ:'zgody'})
    if(!z.trenerzy.length)el(el(widok,'section'),'p','Nie masz przypisanego trenera w tej organizacji.')
    for(const t of z.trenerzy){
      const s=el(widok,'section')
      el(s,'h2','Trener · '+t.nazwa)
      el(s,'p','Każdy zakres działa niezależnie. Cofnięcie jednego nie zmienia pozostałych.','cichy')
      for(const zakres of z.zakresy){
        const w=el(s,'div','','wiersz'),tak=t.zakresy[zakres]
        el(w,'span',nazwyZakresow[zakres])
        el(w,'span',tak?'udzielona':'brak zgody','znak '+(tak?'tak':'nie'))
        const czeka=z.doPotwierdzenia.some(x=>x.odbiorca===t.konto&&x.zakres===zakres)
        if(czeka)el(w,'span','do potwierdzenia','znak nowa')
        przycisk(w,tak?'Cofnij':'Udziel',async()=>{
          await gen({typ:tak?'cofnij':'udziel',odbiorca:t.konto,zakresy:[zakres],klucz:klucz()})
          return (tak?'Cofnięto zgodę · ':'Udzielono zgody · ')+nazwyZakresow[zakres]
        },tak?'grozny':'')
      }
      przycisk(el(s,'div','','akcje'),'Zakończ współpracę z tym trenerem',async()=>{
        await gen({typ:'rozlacz',zawodnik:ja.konto,trener:t.konto,klucz:klucz()})
        return 'Współpraca zakończona, zgody cofnięte.'
      },'grozny')
    }
    const h=el(widok,'section')
    el(h,'h2','Historia zgód')
    const ul=el(h,'ul')
    for(const w of [...z.historia].sort((a,b)=>b.czas-a.czas))el(ul,'li',kiedy(w.czas)+' · '+nazwyZakresow[w.zakres]+' · '+w.odbiorca+' · wersja '+w.wersja+' · '+w.stan+' · tekst '+w.tekst)
    if(!z.historia.length)el(h,'p','Brak wpisów.','cichy')
  },
  async Podopieczni(){
    const lista=await gen({typ:'podopieczni'}),s=el(widok,'section')
    el(s,'h2','Podopieczni i zakresy zgód')
    if(!lista.length)el(s,'p','Żaden zawodnik nie udzielił Ci zgody.','cichy')
    for(const p of lista){
      const w=el(s,'div','','wiersz')
      el(w,'span',p.nazwa)
      const z=el(w,'span')
      for(const zakres of p.zakresy)el(z,'span',nazwyZakresow[zakres],'znak tak')
      przycisk(w,'Zakończ współpracę',async()=>{await gen({typ:'rozlacz',zawodnik:p.zawodnik,trener:ja.konto,klucz:klucz()});return 'Współpraca zakończona.'},'grozny')
    }
  },
  async Członkowie(){
    const c=await gen({typ:'czlonkowie'}),s=el(widok,'section')
    el(s,'h2','Członkowie · '+ja.organizacja)
    for(const o of c.osoby){
      const w=el(s,'div','','wiersz')
      el(w,'span',o.nazwa+' ('+o.konto+')')
      const r=el(w,'span')
      for(const rola of o.role){
        el(r,'span',nazwyRol[rola],'znak tak')
        przycisk(r,'Odbierz · '+nazwyRol[rola],async()=>{
          await gen({typ:'odbierz',konto:o.konto,rola,powod:'decyzja zarządcy',klucz:klucz()})
          return 'Odebrano rolę.'
        },'grozny')
      }
    }
    const n=el(widok,'section')
    el(n,'h2','Nadaj rolę')
    const konto=pole(n,'Identyfikator konta'),rola=wybor(n,'Rola',c.role.map(r=>[r,nazwyRol[r]]))
    przycisk(n,'Nadaj rolę',async()=>{await gen({typ:'nadaj',konto:konto.value.trim(),rola:rola.value,klucz:klucz()});return 'Nadano rolę.'})
    const rel=el(widok,'section')
    el(rel,'h2','Relacje trenerskie')
    const trenerzy=c.osoby.filter(o=>o.role.includes('trener')),zawodnicy=c.osoby.filter(o=>o.role.includes('zawodnik'))
    for(const x of c.relacje){
      const w=el(rel,'div','','wiersz')
      el(w,'span',x.zawodnik+' → trener '+x.trener)
      const inni=trenerzy.filter(t=>t.konto!==x.trener)
      if(inni.length){
        const na=wybor(w,'Nowy trener',inni.map(t=>[t.konto,t.nazwa]))
        przycisk(w,'Zmień trenera',async()=>{await gen({typ:'zmienTrenera',zawodnik:x.zawodnik,z:x.trener,na:na.value,klucz:klucz()});return 'Zmieniono trenera. Dotychczasowe zgody wygasły.'},'drugi')
      }
      przycisk(w,'Rozłącz',async()=>{await gen({typ:'rozlacz',zawodnik:x.zawodnik,trener:x.trener,klucz:klucz()});return 'Relacja zakończona.'},'grozny')
    }
    if(!c.relacje.length)el(rel,'p','Brak relacji.','cichy')
    if(trenerzy.length&&zawodnicy.length){
      el(rel,'h3','Nowa relacja')
      const z=wybor(rel,'Zawodnik',zawodnicy.map(o=>[o.konto,o.nazwa])),t=wybor(rel,'Trener',trenerzy.map(o=>[o.konto,o.nazwa]))
      przycisk(rel,'Połącz',async()=>{await gen({typ:'polacz',zawodnik:z.value,trener:t.value,klucz:klucz()});return 'Połączono zawodnika z trenerem.'})
    }
    if(ja.odswiezenieOne)el(widok,'p','Zmiany ról i relacji obowiązują od razu dla sesji i uprawnień. Lista osób w studiu One odświeży się przy ponownym uruchomieniu.','cichy')
  },
  async Historia(){
    const h=await gen({typ:'historia'}),s=el(widok,'section')
    el(s,'h2','Historia członkostwa · '+ja.organizacja)
    const ul=el(s,'ul')
    for(const w of [...h].reverse())el(ul,'li',kiedy(w.czas)+' · '+(w.typ.endsWith('nadane')?'nadano':'odebrano')+' · '+nazwyRol[w.rola]+' · przez '+w.autor+(w.powod?' · '+w.powod:''))
  },
  async Powiadomienia(){
    const z=await api('zdarzenia'),s=el(widok,'section')
    el(s,'h2','Powiadomienia')
    if(z.wstrzymane)el(s,'p','Część powiadomień społecznościowych czeka na decyzję o imporcie.','cichy')
    if(!z.zdarzenia.length)el(s,'p','Brak powiadomień.','cichy')
    for(const x of z.zdarzenia){
      const w=el(s,'div','','wiersz')
      el(w,'span',x.typ+(x.czas?' · '+kiedy(x.czas):''))
      if(x.nowa){
        el(w,'span','nowe','znak nowa')
        przycisk(w,'Oznacz jako przeczytane',async()=>{await api('zdarzenia',{nr:x.nr})},'drugi')
      }else el(w,'span','przeczytane','znak')
    }
  }
}
function dostepne(){
  const lista=['Konto','Organizacje']
  if(ja.rola==='zawodnik')lista.push('Zgody')
  if(ja.rola==='trener')lista.push('Podopieczni')
  if(['wlasciciel','administrator'].includes(ja.rola))lista.push('Członkowie')
  if(ja.org!=='platforma')lista.push('Historia','Powiadomienia')
  return lista
}
async function rysuj(){
  widok.replaceChildren()
  if(!sesja)return logowanie()
  ja=await gen({typ:'ja'})
  kto.textContent=ja.nazwa+' · '+nazwyRol[ja.rola]+' · '+ja.organizacja+(ja.demo?' · tryb demonstracyjny':'')
  const lista=dostepne()
  if(!lista.includes(aktywna))aktywna='Konto'
  zakladki.replaceChildren()
  for(const n of lista){
    const b=el(zakladki,'button',n)
    b.type='button'
    if(n===aktywna)b.setAttribute('aria-current','page')
    b.addEventListener('click',()=>{aktywna=n;komunikat.textContent='';odswiez()})
  }
  await sekcje[aktywna]()
}
// Utrata sesji (zmiana dostępu, wygaśnięcie) zawsze wraca do logowania z komunikatem.
async function odswiez(){
  try{await rysuj()}catch(e){
    komunikat.textContent=e.message
    if(e.kod===401){sesja=null;ja=null;await rysuj().catch(()=>{})}
  }
}
odswiez()
