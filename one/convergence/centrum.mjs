// Genesis Control Center Pro. Panel działa na sesji tożsamości (trasa wejscie): osoba loguje się
// dowodem od dostawcy, wybiera organizację i rolę, a każde polecenie rozstrzyga Genesis w obrębie
// tej roli. Dane sportowe nie są tu dostępne dla nikogo. Treść trafia do DOM wyłącznie jako tekst.
const widok=document.getElementById('widok'),zakladki=document.getElementById('zakladki')
const komunikat=document.getElementById('komunikat'),kto=document.getElementById('kto')
let zeton=null,ja=null,kontekst=null,aktywna='Konto',srodowisko=null
// Osoba zalogowana w BiegaMy.run, która nie ma jeszcze profilu One. Dowód żyje kilka minut i tylko w pamięci strony.
let pierwsze=null,ostatniEmail=''
const sesjeOne=new Map()
const nazwyZakresow={plan:'Plan treningowy',treningi:'Treningi i raporty',tetno:'Tętno',odczucia:'Odczucia',zywienie:'Żywienie',wizyty:'Wizyty w studiu'}
const nazwyRol={zawodnik:'Zawodnik',trener:'Trener',wlasciciel:'Właściciel',pracownik:'Pracownik',administrator:'Administrator',klub:'Klub',operator:'Operator'}
const stanyZaproszen={oczekuje:'Czeka na odpowiedź',przyjete:'Przyjęte',odrzucone:'Odrzucone',cofniete:'Cofnięte',wygaslo:'Wygasło'}
const zmiany={'czlonkostwo.nadane':'rola nadana','czlonkostwo.odebrane':'rola odebrana'}
const grupy=[['Właściciele i administratorzy',['wlasciciel','administrator']],['Pracownicy',['pracownik']],['Trenerzy',['trener']],['Zawodnicy',['zawodnik']],['Klub',['klub']]]
const bledy={400:'Sprawdź wpisane dane.',401:'Sesja wygasła albo dostęp się zmienił. Zaloguj się ponownie.',403:'Brak uprawnień do tej operacji.',
  404:'Nie znaleziono.',409:'Stan zmienił się w międzyczasie albo operacja jest niedozwolona w tym stanie.',429:'Osiągnięto limit.'}
const zarzadza=()=>['wlasciciel','administrator'].includes(kontekst?.rola)

function el(rodzic,tag,tekst='',klasa=''){
  const e=document.createElement(tag)
  if(tekst)e.textContent=tekst
  if(klasa)e.className=klasa
  rodzic.append(e)
  return e
}
async function surowe(typ,q={},sesja,rewizja){
  const r=await fetch('/v1',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({typ,q,sesja,rewizja})})
  if(!r.ok)throw Object.assign(Error(bledy[r.status]??'Operacja nie powiodła się.'),{kod:r.status})
  return r.json()
}
const wejscie=q=>surowe('wejscie',zeton?{...q,zeton}:q)
const gen=q=>wejscie({typ:'polecenie',org:kontekst.org,rola:kontekst.rola,q})
const klucz=()=>crypto.randomUUID()
// Wspólna skrzynka należy do One. Panel otwiera sesję One tylko po to, by czytać zdarzenia
// i zapisywać jeden stan przeczytania. Rola bez modułu w pakiecie One korzysta z listy Genesis.
async function one(typ,q={}){
  const k=kontekst.org+'/'+kontekst.rola
  for(let proba=0;proba<2;proba++){
    if(!sesjeOne.has(k))sesjeOne.set(k,(await wejscie({typ:'wejdz',org:kontekst.org,rola:kontekst.rola})).sesja)
    try{
      const s=sesjeOne.get(k),kon=await surowe('kontekst',{},s)
      return await surowe(typ,q,s,kon.rewizja)
    }catch(e){
      sesjeOne.delete(k)
      if(e.kod!==401||proba)throw e
    }
  }
}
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
      if(e.kod===401&&zeton){
        // Dostęp mógł się zmienić. Sprawdzamy, czy sama sesja tożsamości jeszcze żyje.
        try{await wejscie({typ:'ja'})}catch{wyczysc()}
        await rysuj().catch(()=>{})
      }
    }finally{
      b.disabled=false
      widok.setAttribute('aria-busy','false')
    }
  })
  return b
}
function pole(rodzic,nazwa,wartosc='',tag='input'){
  const l=el(rodzic,'label',nazwa),i=el(l,tag)
  i.value=wartosc
  return i
}
function wybor(rodzic,nazwa,opcje){
  const l=el(rodzic,'label',nazwa),s=el(l,'select')
  for(const [v,t] of opcje){const o=el(s,'option',t);o.value=v}
  return s
}
const kiedy=ms=>new Date(ms).toLocaleString('pl-PL',{timeZone:'Europe/Warsaw',dateStyle:'medium',timeStyle:'short'})
function wyczysc(){
  zeton=null
  ja=null
  kontekst=null
  aktywna='Konto'
  sesjeOne.clear()
}
const zapamietaj=w=>{zeton=w.zeton;pierwsze=null}
const kontoweLogowanie=()=>srodowisko.dostawcy.find(d=>d.publiczne)
// Pola konta BiegaMy.run. Hasło idzie z przeglądarki wprost do dostawcy logowania, serwer One go nie widzi.
function polaKonta(s,d){
  const email=pole(s,'E-mail',ostatniEmail),haslo=pole(s,'Hasło'),kod=pole(s,'Kod z aplikacji (jeśli go używasz)')
  Object.assign(email,{type:'email',autocomplete:'username'})
  Object.assign(haslo,{type:'password',autocomplete:'current-password'})
  Object.assign(kod,{inputMode:'numeric',autocomplete:'one-time-code'})
  return async()=>{
    const {dowodBiegaMy}=await import('/logowanie.mjs')
    const w=await dowodBiegaMy(d.publiczne,{email:email.value,haslo:haslo.value,kod:kod.value})
    ostatniEmail=email.value.trim()
    haslo.value=kod.value=''
    return w
  }
}
// Ponowne potwierdzenie osoby przed kopią danych i usunięciem konta.
function potwierdzenie(s){
  const d=kontoweLogowanie()
  if(d){
    const dowod=polaKonta(s,d)
    return async uzyj=>{
      const w=await dowod()
      try{return await uzyj({dostawca:d.nazwa,dowod:w.dowod})}finally{await w.zakoncz()}
    }
  }
  const inny=srodowisko.dostawcy.find(x=>!x.laboratoryjny),pole2=pole(s,'Nowy dowód logowania','','textarea')
  return uzyj=>uzyj({dostawca:inny.nazwa,dowod:pole2.value.trim()})
}
function pobierz(nazwa,tresc,typ){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([tresc],{type:typ}))
  a.download=nazwa
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
const zakresyModeracji={zdjecia:'Tylko zdjęcia',wszystko:'Zdjęcia i zgłoszenia'}
const nazwyZdarzen={'konto.utworzone':'utworzono profil','konto.zmienione':'zmieniono nazwę','konto.zawieszone':'zawieszono konto','konto.przywrocone':'przywrócono konto','konto.powiazane':'powiązano z logowaniem',
  'zaproszenie.wyslane':'wysłano zaproszenie','zaproszenie.przyjete':'przyjęto zaproszenie','zaproszenie.odrzucone':'odrzucono zaproszenie','zaproszenie.cofniete':'cofnięto zaproszenie',
  'moderator.wyznaczony':'wyznaczono do moderacji','moderator.odwolany':'zakończono moderację','czlonkostwo.nadane':'nadano rolę','czlonkostwo.odebrane':'odebrano rolę',
  'relacja.utworzona':'rozpoczęto współpracę z trenerem','relacja.zakonczona':'zakończono współpracę z trenerem','zgoda.udzielona':'udzielono zgody','zgoda.cofnieta':'cofnięto zgodę'}
const nazwyPol={wykonal:'wykonane przez',powiazano:'powiązano',powod:'powód',tresc:'treść',zrodlo:'źródło',szerokosc:'szerokość',wysokosc:'wysokość',jpeg_base64:'zdjęcie',
  tydzien_i_dzien:'tydzień i dzień',przed:'przed zmianą',propozycja:'po zmianie',zgodaAutora:'zgoda autora',zgodaAdresata:'zgoda adresata',ukryty:'ukryte'}
// Czytelna wersja kopii danych. Powstaje w przeglądarce, wyłącznie z węzłów tekstowych.
function czytelna(k){
  const d=document.implementation.createHTMLDocument('Kopia danych BiegaMy One'),h=(r,t,x)=>{const e=d.createElement(t);if(x!==undefined)e.textContent=x;r.append(e);return e}
  const m=d.createElement('meta')
  m.setAttribute('charset','utf-8')
  d.head.prepend(m)
  function wartosc(r,v,pole){
    if(Array.isArray(v)){
      if(!v.length)return h(r,'span','brak')
      const lista=h(r,'ul')
      for(const x of v)wartosc(h(lista,'li'),x)
    }else if(v&&typeof v==='object'){
      const lista=h(r,'dl')
      for(const [n,x] of Object.entries(v)){h(lista,'dt',nazwyPol[n]??n.replaceAll('_',' '));wartosc(h(lista,'dd'),x,n)}
    }else if(pole==='zdarzenie')h(r,'span',nazwyZdarzen[v]??v)
    else if(pole==='zakres')h(r,'span',zakresyModeracji[v]??v)
    else if(pole==='jpeg_base64'&&typeof v==='string')h(r,'img').src='data:image/jpeg;base64,'+v
    else h(r,'span',v===null?'brak':typeof v==='number'&&v>1e12&&v<1e13?kiedy(v):v===true?'tak':v===false?'nie':String(v))
  }
  h(d.body,'h1','Kopia danych BiegaMy One')
  h(d.body,'p','Wykonano: '+kiedy(Date.parse(k.wykonano)))
  for(const t of k.objasnienia)h(d.body,'p',t)
  h(d.body,'h2','Konto, role i zgody')
  wartosc(d.body,k.tozsamosc)
  for(const s of k.dane){h(d.body,'h2',s.sekcja);wartosc(d.body,s.wiersze)}
  const styl='body{font:16px/1.5 system-ui;max-width:60rem;margin:2rem auto;padding:0 1rem}dl{border-left:3px solid #ccc;padding-left:1rem}dt{color:#555}dd{margin:0 0 .5rem}img{max-width:20rem}'
  return '<!doctype html>\n'+d.documentElement.outerHTML.replace('</head>','<style>'+styl+'</style></head>')
}

async function logowanie(){
  zakladki.replaceChildren()
  kto.textContent='Genesis Control Center'
  srodowisko??=await surowe('wejscie',{typ:'dostawcy'})
  const docelowi=srodowisko.dostawcy.filter(d=>!d.laboratoryjny),operator=srodowisko.dostawcy.some(d=>d.nazwa==='operator')
  if(srodowisko.laboratorium)el(widok,'p','Tryb laboratoryjny. Dane syntetyczne, logowanie próbne.','cichy')
  if(pierwsze){
    const s=el(widok,'section')
    el(s,'h2','Pierwsze wejście do One')
    el(s,'p','Twoje konto BiegaMy.run działa. Nie zakładasz nowego, tworzysz tylko profil w One. E-mail i hasło pozostają bez zmian.')
    const nazwa=pole(s,'Jak mamy Cię nazywać w One?',pierwsze.nazwa)
    el(s,'p','Tę nazwę zobaczą Twój trener i organizacja. Profil nie ma żadnej roli, dopóki nie przyjmiesz zaproszenia albo nie założysz organizacji.','cichy')
    przycisk(s,'Utwórz profil One',async()=>{
      try{zapamietaj(await surowe('wejscie',{typ:'zarejestruj',dostawca:pierwsze.dostawca,dowod:pierwsze.dowod,nazwa:nazwa.value.trim()}))}
      catch(e){
        if(e.kod===400)throw e
        pierwsze=null
        throw Object.assign(Error(e.kod===409?'Ten profil One istnieje, ale jest zablokowany. Napisz do obsługi.':'Minęło za dużo czasu. Zaloguj się jeszcze raz.'),{kod:e.kod})
      }
      return 'Profil One gotowy.'
    })
    przycisk(s,'Wróć do logowania',async()=>{pierwsze=null},'drugi')
    return
  }
  const konto=kontoweLogowanie()
  if(konto){
    const s=el(widok,'section')
    el(s,'h2','Zaloguj się kontem BiegaMy.run')
    el(s,'p','Ten sam e-mail i hasło co w BiegaMy.run. Hasło trafia wprost do logowania BiegaMy.run, serwer One go nie widzi.','cichy')
    const dowod=polaKonta(s,konto)
    const b=przycisk(s,'Zaloguj się',async()=>{
      const w=await dowod()
      try{zapamietaj(await surowe('wejscie',{typ:'zaloguj',dostawca:konto.nazwa,dowod:w.dowod}))}
      catch(e){
        // Logowanie się udało, więc odmowa One oznacza brak profilu.
        if(e.kod!==401)throw e
        pierwsze={dostawca:konto.nazwa,dowod:w.dowod,nazwa:w.nazwa}
      }finally{await w.zakoncz()}
    })
    s.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT')b.click()})
  }
  const probni=docelowi.filter(d=>!d.publiczne)
  if(probni.length){
    const s=el(widok,'section')
    el(s,'h2','Zaloguj się')
    const dostawca=probni.length>1?wybor(s,'Dostawca logowania',probni.map(d=>[d.nazwa,d.nazwa])):{value:probni[0].nazwa}
    const dowod=pole(s,'Dowód logowania','','textarea')
    el(s,'p','Dowód wydaje dostawca logowania. Panel nie zna hasła ani adresu e-mail.','cichy')
    przycisk(s,'Wejdź',async()=>zapamietaj(await surowe('wejscie',{typ:'zaloguj',dostawca:dostawca.value,dowod:dowod.value.trim()})))
    const r=el(widok,'section')
    el(r,'h2','Pierwsze wejście')
    const dowodR=pole(r,'Dowód rejestracji','','textarea'),id=srodowisko.laboratorium?pole(r,'Identyfikator konta'):null,nazwa=pole(r,'Imię lub pseudonim')
    el(r,'p',(id?'Identyfikator: małe litery, cyfry, myślnik. ':'')+'Nowe konto nie ma żadnej roli, dopóki nie przyjmie zaproszenia albo nie założy organizacji.','cichy')
    przycisk(r,'Załóż konto',async()=>zapamietaj(await surowe('wejscie',{typ:'zarejestruj',dostawca:dostawca.value,dowod:dowodR.value.trim(),...(id?{id:id.value.trim()}:{}),nazwa:nazwa.value.trim()})))
  }
  if(operator){
    const s=el(widok,'section')
    el(s,'h2','Kod operatora')
    const konto=pole(s,'Konto'),kod=pole(s,'Kod jednorazowy')
    el(s,'p','Tylko w laboratorium. Kod wydaje operator w terminalu serwera na dwie minuty.','cichy')
    przycisk(s,'Wejdź kodem',async()=>zapamietaj(await surowe('wejscie',{typ:'zaloguj',dostawca:'operator',dowod:konto.value.trim()+':'+kod.value.trim()})),'drugi')
  }
}
const sekcje={
  async Konto(s){
    el(s,'h2',ja.nazwa)
    el(s,'p','Konto '+ja.konto+(ja.laboratoryjna?' · sesja laboratoryjna':''),'cichy')
    el(s,'p','Ten numer podaj trenerowi albo klubowi, żeby mogli Cię zaprosić.','cichy')
    const nazwa=pole(s,'Imię lub pseudonim',ja.nazwa)
    if(kontekst)przycisk(s,'Zapisz nazwę',async()=>{await gen({typ:'nazwa',nazwa:nazwa.value.trim(),klucz:klucz()});return 'Zapisano.'})
    else el(s,'p','Nazwę zmienisz po dołączeniu do organizacji.','cichy')
    el(s,'h3','Twoje role')
    if(!ja.role.length)el(s,'p','Nie masz jeszcze żadnej roli. Przyjmij zaproszenie albo załóż organizację.')
    for(const r of ja.role){
      const w=el(s,'div','','wiersz'),czynna=kontekst&&r.org===kontekst.org&&r.rola===kontekst.rola
      el(w,'span',r.nazwa+' · '+nazwyRol[r.rola])
      if(!ja.wzmocnione&&srodowisko.roleWzmocnione.includes(r.rola)){
        el(w,'span','wymaga drugiego składnika','znak nie')
        continue
      }
      if(czynna)el(w,'span','aktywna','znak tak')
      else przycisk(w,'Przełącz',async()=>{kontekst={org:r.org,rola:r.rola};return 'Aktywna rola: '+nazwyRol[r.rola]+' w '+r.nazwa+'.'},'drugi')
    }
    if(!ja.wzmocnione&&ja.role.some(r=>srodowisko.roleWzmocnione.includes(r.rola)))
      el(s,'p','Role z dostępem do danych innych osób otwiera logowanie z kodem z aplikacji. Włącz drugi składnik w ustawieniach konta BiegaMy.run i zaloguj się ponownie.')
    if(kontekst)przycisk(s,'Otwórz One',async()=>{
      let w
      try{w=await wejscie({typ:'wejdz',org:kontekst.org,rola:kontekst.rola})}
      catch(e){throw e.kod===403?Object.assign(Error('Ta rola nie ma ekranu w One. Zarządzasz nią tutaj.'),{kod:403}):e}
      sessionStorage.setItem('one-wejscie',w.sesja)
      location.assign('/')
    })
    przycisk(s,'Wyloguj',async()=>{await wejscie({typ:'wyloguj'}).catch(()=>{});wyczysc()},'drugi')
  },
  async 'Moje dane'(s){
    const m=await wejscie({typ:'mojeDane'})
    el(s,'h2','Moje dane')
    el(s,'p','Kopia danych i usunięcie konta wymagają ponownego potwierdzenia, że to Ty.')
    const potwierdz=potwierdzenie(s)
    el(s,'h3','Kopia danych')
    el(s,'p','Wszystko, co One zapisał o Tobie: konto, role, zgody, treningi, oceny, posiłki, wpisy, zdjęcia. Inne osoby występują tylko przez swoją rolę.','cichy')
    przycisk(s,'Pobierz kopię danych',async()=>{
      const k=await potwierdz(q=>wejscie({typ:'kopiaDanych',konto:m.numer,...q}))
      pobierz('biegamy-one-kopia-danych.json',JSON.stringify(k,null,1),'application/json')
      pobierz('biegamy-one-kopia-danych.html',czytelna(k),'text/html')
      return 'Pobrano dwa pliki: do przeczytania (HTML) i do przeniesienia (JSON).'
    })
    el(s,'h3','Usunięcie konta One')
    if(m.przeszkody.length){
      for(const x of m.przeszkody)el(s,'p',x.powod==='Ostatni właściciel'?'Jesteś jedyną osobą, która zarządza organizacją '+x.organizacja+'. Przekaż rolę właściciela albo zamknij tę organizację.':x.powod+(x.organizacja?': '+x.organizacja:''))
      return
    }
    const lista=el(s,'ul')
    for(const t of ['Od razu tracisz dostęp do One, a trener i organizacje tracą dostęp do Twoich danych.','Znikają: nazwa, treningi, plany, oceny, wiadomości, posiłki, wpisy, komentarze, zdjęcia, znajomi, pojedynki.',
      'Zostaje historia ról i zgód pod losowym numerem, bez nazwy i bez powiązania z Tobą.','Kopie zapasowe są czyszczone tak samo.','Konto BiegaMy.run działa dalej. Usuniesz je w BiegaMy.run.'])el(lista,'li',t)
    el(s,'p','Tej operacji nie da się cofnąć. Jeśli chcesz zachować dane, najpierw pobierz ich kopię.')
    const napis=pole(s,'Wpisz USUŃ KONTO')
    przycisk(s,'Usuń konto na zawsze',async()=>{
      if(napis.value.trim()!=='USUŃ KONTO')throw Error('Wpisz dokładnie: USUŃ KONTO')
      const w=await potwierdz(q=>wejscie({typ:'usunKonto',konto:m.numer,...q,potwierdzenie:'USUŃ KONTO',klucz:klucz()}))
      wyczysc()
      ostatniEmail=''
      return w.gotowe?'Konto One i jego dane zostały usunięte.':'Konto One zostało zamknięte. Usuwanie danych dokończy się automatycznie.'
    },'grozny')
  },
  async Zaproszenia(s){
    el(s,'h2','Zaproszenia do Ciebie')
    if(!ja.zaproszenia.length)el(s,'p','Brak oczekujących zaproszeń.')
    for(const z of ja.zaproszenia){
      const w=el(s,'div','','wiersz')
      el(w,'span',z.organizacja+' · '+nazwyRol[z.rola]+' · ważne do '+kiedy(z.wygasa))
      const a=el(w,'span','','akcje'),odp=tak=>wejscie({typ:'odpowiedz',org:z.org,rola:z.rola,tak,klucz:klucz()})
      przycisk(a,'Przyjmij',async()=>{await odp(true);kontekst={org:z.org,rola:z.rola};return 'Dołączono do '+z.organizacja+'.'})
      przycisk(a,'Odrzuć',async()=>{await odp(false);return 'Odrzucono zaproszenie.'},'drugi')
    }
    el(s,'p','Przyjęcie zaproszenia nadaje tylko wskazaną rolę. Zgody na dane sportowe udzielasz osobno.','cichy')
  },
  async 'Nowa organizacja'(s){
    el(s,'h2','Załóż organizację')
    const rodzaj=wybor(s,'Rodzaj',srodowisko.rodzaje.map(r=>[r.id,r.nazwa])),id=pole(s,'Identyfikator'),nazwa=pole(s,'Nazwa')
    el(s,'p','Zostajesz właścicielem. Niezależny trener dostaje też rolę trenera. Pakiet startowy przydziela One, bez płatności. Właściciel nie widzi danych sportowych zawodników bez ich zgody.','cichy')
    przycisk(s,'Załóż',async()=>{
      const w=await wejscie({typ:'zaloz',id:id.value.trim(),nazwa:nazwa.value.trim(),rodzaj:rodzaj.value,klucz:klucz()})
      kontekst={org:id.value.trim(),rola:'wlasciciel'}
      aktywna='Organizacja'
      return 'Organizacja założona. Pakiet startowy: '+w.pakiet+'.'
    })
  },
  async Organizacja(s){
    const o=await gen({typ:'organizacja'}),p=await gen({typ:'pakiet'})
    el(s,'h2',o.nazwa)
    el(s,'p','Twoja aktywna rola: '+nazwyRol[kontekst.rola],'cichy')
    el(s,'p',p?'Rodzaj: '+srodowisko.rodzaje.find(r=>r.id===p.rodzaj).nazwa+' · pakiet '+p.nazwa+'. Pakietem zarządza One.':'Pakietem zarządza One.','cichy')
    if(zarzadza()){
      const fit=(await gen({typ:'dopuszczenia'})).find(d=>d.bramka==='import-fit'&&d.stan==='aktywne')
      el(s,'p',fit?'Zatwierdzanie biegów FIT: organizacja dopuszczona, tylko dane syntetyczne.':
        'Zatwierdzanie biegów FIT: organizacja niedopuszczona. O dopuszczeniu decyduje operator platformy.','cichy')
    }
    if(kontekst.rola==='wlasciciel'){
      const nazwa=pole(s,'Nazwa organizacji',o.nazwa)
      przycisk(s,'Zmień nazwę organizacji',async()=>{await gen({typ:'nazwaOrganizacji',nazwa:nazwa.value.trim(),klucz:klucz()});return 'Zmieniono nazwę.'})
    }
    el(s,'h3','Odejście')
    el(s,'p','Odejście zamyka wszystkie Twoje role w tej organizacji, relacje z trenerami i udzielone zgody. Dziennik aktywności zostaje przy Twoim koncie.','cichy')
    przycisk(s,'Opuść organizację',async()=>{
      await gen({typ:'opusc',klucz:klucz()})
      kontekst=null
      aktywna='Konto'
      return 'Opuszczono organizację.'
    },'grozny')
    if(kontekst.rola==='wlasciciel'){
      el(s,'h3','Zamknięcie organizacji')
      el(s,'p','Możliwe, gdy nie ma w niej nikogo poza Tobą. Oczekujące zaproszenia zostaną cofnięte. Zamkniętej organizacji nie da się otworzyć ponownie.','cichy')
      przycisk(s,'Zamknij organizację',async()=>{
        try{await gen({typ:'zamknijOrganizacje',klucz:klucz()})}
        catch(e){throw e.kod===409?Object.assign(Error('W organizacji są jeszcze inne osoby. Najpierw zakończ ich członkostwo albo przekaż własność.'),{kod:409}):e}
        kontekst=null
        aktywna='Konto'
        return 'Organizacja zamknięta.'
      },'grozny')
    }
  },
  async Moderatorzy(s){
    const lista=await gen({typ:'moderatorzy'}),c=await gen({typ:'czlonkowie'})
    el(s,'h2','Moderatorzy')
    el(s,'p','Moderator zdjęć zgadza się na publikację zdjęcia albo ją odrzuca. Moderator zdjęć i zgłoszeń może też ukryć zgłoszony wpis lub komentarz. Żaden nie widzi treningów, nie zarządza ludźmi i nie ocenia własnych treści.','cichy')
    if(!lista.length)el(s,'p','Nikt nie jest wyznaczony. Zdjęcia i zgłoszenia czekają.')
    const wyznacz=(konto,zakres)=>gen({typ:'wyznaczModeratora',konto,zakres,klucz:klucz()})
    for(const m of lista){
      const w=el(s,'div','','wiersz')
      el(w,'span',m.nazwa+' · '+zakresyModeracji[m.zakres].toLowerCase()+' · od '+kiedy(m.czas))
      if(kontekst.rola!=='wlasciciel')continue
      const inny=m.zakres==='zdjecia'?'wszystko':'zdjecia'
      przycisk(w,'Zmień na: '+zakresyModeracji[inny].toLowerCase(),async()=>{await wyznacz(m.konto,inny);return 'Zmieniono zakres moderacji.'},'drugi')
      przycisk(w,'Odwołaj',async()=>{await gen({typ:'odwolajModeratora',konto:m.konto,powod:'decyzja właściciela',klucz:klucz()});return 'Odwołano moderatora.'},'grozny')
    }
    const wolni=c.osoby.filter(o=>!lista.some(m=>m.konto===o.konto))
    if(kontekst.rola!=='wlasciciel'||!wolni.length)return
    const kogo=wybor(s,'Osoba',wolni.map(o=>[o.konto,o.nazwa+' ('+o.konto+')']))
    const zakres=wybor(s,'Zakres moderacji',Object.entries(zakresyModeracji))
    przycisk(s,'Wyznacz do moderacji',async()=>{await wyznacz(kogo.value,zakres.value);return 'Wyznaczono moderatora.'})
  },
  async Członkowie(s){
    const c=await gen({typ:'czlonkowie'})
    el(s,'h2','Członkowie')
    el(s,'p','Widzisz role i relacje. Danych sportowych zawodników ta sekcja nie pokazuje nikomu.','cichy')
    for(const [tytul,role] of grupy){
      const osoby=c.osoby.filter(o=>o.role.some(r=>role.includes(r)))
      if(!osoby.length)continue
      el(s,'h3',tytul+' ('+osoby.length+')')
      for(const o of osoby){
        const w=el(s,'div','','wiersz')
        el(w,'span',o.nazwa+' ('+o.konto+') · '+o.role.map(r=>nazwyRol[r]).join(', '))
        const a=el(w,'span','','akcje')
        for(const r of o.role.filter(r=>role.includes(r))){
          przycisk(a,'Odbierz: '+nazwyRol[r],async()=>{await gen({typ:'odbierz',konto:o.konto,rola:r,powod:'decyzja zarządcy',klucz:klucz()});return 'Odebrano rolę.'},'grozny')
        }
      }
    }
    el(s,'h3','Dodatkowa rola dla członka')
    const konto=wybor(s,'Członek',c.osoby.map(o=>[o.konto,o.nazwa+' ('+o.konto+')'])),rola=wybor(s,'Dodatkowa rola',c.role.map(r=>[r,nazwyRol[r]]))
    el(s,'p','Nową osobę dodaje się przez zaproszenie. Tu nadajesz kolejną rolę komuś, kto już jest w organizacji.','cichy')
    przycisk(s,'Nadaj rolę',async()=>{await gen({typ:'nadaj',konto:konto.value,rola:rola.value,klucz:klucz()});return 'Nadano rolę.'})
    el(s,'h3','Historia członka')
    const kogo=wybor(s,'Historia osoby',c.osoby.map(o=>[o.konto,o.nazwa+' ('+o.konto+')']))
    const lista=el(s,'ul')
    przycisk(s,'Pokaż historię',async()=>{
      const h=await gen({typ:'historiaKonta',konto:kogo.value})
      sekcje.Członkowie.historia=h.map(x=>kiedy(x.czas)+' · '+nazwyRol[x.rola]+' · '+zmiany[x.typ]+(x.powod?' · '+x.powod:''))
    },'drugi')
    for(const t of sekcje.Członkowie.historia??[])el(lista,'li',t)
    sekcje.Członkowie.historia=null
  },
  async 'Zaproszenia organizacji'(s){
    const c=await gen({typ:'czlonkowie'}),lista=await gen({typ:'zaproszenia'})
    el(s,'h2','Zaproś do organizacji')
    const konto=pole(s,'Identyfikator konta'),rola=wybor(s,'Rola w organizacji',c.role.map(r=>[r,nazwyRol[r]]))
    el(s,'p','Zaproszenie jest ważne 14 dni. Rola powstaje dopiero po zgodzie zaproszonej osoby.','cichy')
    przycisk(s,'Wyślij zaproszenie',async()=>{await gen({typ:'zapros',konto:konto.value.trim(),rola:rola.value,klucz:klucz()});return 'Wysłano zaproszenie.'})
    el(s,'h3','Wysłane zaproszenia')
    if(!lista.length)el(s,'p','Brak zaproszeń.')
    for(const z of lista){
      const w=el(s,'div','','wiersz')
      el(w,'span',z.konto+' · '+nazwyRol[z.rola]+' · '+kiedy(z.czas))
      el(w,'span',stanyZaproszen[z.stan],'znak '+(z.stan==='przyjete'?'tak':z.stan==='oczekuje'?'nowa':'nie'))
      if(z.stan==='oczekuje')przycisk(w,'Cofnij',async()=>{await gen({typ:'cofnijZaproszenie',konto:z.konto,rola:z.rola,klucz:klucz()});return 'Cofnięto zaproszenie.'},'drugi')
    }
  },
  async Relacje(s){
    const c=await gen({typ:'czlonkowie'})
    const zawodnicy=c.osoby.filter(o=>o.role.includes('zawodnik')),trenerzy=c.osoby.filter(o=>o.role.includes('trener'))
    const nazwa=k=>c.osoby.find(o=>o.konto===k)?.nazwa??k
    el(s,'h2','Relacje trenerskie')
    if(!c.relacje.length)el(s,'p','Brak relacji.')
    for(const r of c.relacje){
      const w=el(s,'div','','wiersz')
      el(w,'span',nazwa(r.zawodnik)+' → '+nazwa(r.trener))
      const a=el(w,'span','','akcje'),inni=trenerzy.filter(t=>t.konto!==r.trener)
      if(inni.length){
        const na=wybor(a,'Nowy trener dla '+nazwa(r.zawodnik),inni.map(t=>[t.konto,t.nazwa]))
        przycisk(a,'Zmień trenera',async()=>{
          await gen({typ:'zmienTrenera',zawodnik:r.zawodnik,z:r.trener,na:na.value,klucz:klucz()})
          return 'Zmieniono trenera. Zgody wygasły, zawodnik decyduje o nich ponownie.'
        })
      }
      przycisk(a,'Rozłącz',async()=>{await gen({typ:'rozlacz',zawodnik:r.zawodnik,trener:r.trener,klucz:klucz()});return 'Rozłączono.'},'grozny')
    }
    const wolni=zawodnicy.filter(z=>!c.relacje.some(r=>r.zawodnik===z.konto))
    if(wolni.length&&trenerzy.length){
      el(s,'h3','Nowa relacja')
      const z=wybor(s,'Zawodnik',wolni.map(o=>[o.konto,o.nazwa])),t=wybor(s,'Trener',trenerzy.map(o=>[o.konto,o.nazwa]))
      przycisk(s,'Połącz',async()=>{await gen({typ:'polacz',zawodnik:z.value,trener:t.value,klucz:klucz()});return 'Połączono. Trener zobaczy dane dopiero po zgodzie zawodnika.'})
    }
  },
  async Zgody(s){
    const z=await gen({typ:'zgody'})
    el(s,'h2','Zgody dla trenera')
    if(!z.trenerzy.length)el(s,'p','Nie masz przypisanego trenera w tej organizacji.')
    for(const t of z.trenerzy){
      el(s,'h3',t.nazwa)
      for(const zakres of z.zakresy){
        const w=el(s,'div','','wiersz'),tak=t.zakresy[zakres]
        el(w,'span',nazwyZakresow[zakres])
        el(w,'span',tak?'udzielona':'brak','znak '+(tak?'tak':'nie'))
        przycisk(w,(tak?'Cofnij: ':'Udziel: ')+nazwyZakresow[zakres],async()=>{
          await gen({typ:tak?'cofnij':'udziel',odbiorca:t.konto,zakresy:[zakres],klucz:klucz()})
          return tak?'Cofnięto zgodę.':'Udzielono zgody.'
        },tak?'grozny':'')
      }
      przycisk(s,'Rozłącz się z trenerem '+t.nazwa,async()=>{await gen({typ:'rozlacz',zawodnik:ja.konto,trener:t.konto,klucz:klucz()});return 'Rozłączono.'},'grozny')
    }
    if(z.doPotwierdzenia.length){
      el(s,'h3','Do ponownego potwierdzenia')
      for(const d of z.doPotwierdzenia)el(s,'p',nazwyZakresow[d.zakres]??d.zakres)
    }
    el(s,'h3','Historia zgód')
    const lista=el(s,'ul')
    for(const h of z.historia.slice(-30).reverse())el(lista,'li',kiedy(h.czas)+' · '+(nazwyZakresow[h.zakres]??h.zakres)+' · '+h.stan+' · wersja '+h.wersja)
  },
  async Podopieczni(s){
    const lista=await gen({typ:'podopieczni'})
    el(s,'h2','Podopieczni')
    if(!lista.length)el(s,'p','Nikt nie udzielił Ci jeszcze zgody.')
    for(const p of lista){
      const w=el(s,'div','','wiersz')
      el(w,'span',p.nazwa)
      el(w,'span',p.zakresy.map(z=>nazwyZakresow[z]).join(', '),'cichy')
    }
    el(s,'p','Zakres danych wybiera zawodnik. Dane sportowe zobaczysz w One, tylko w udzielonych zakresach.','cichy')
  },
  async Historia(s){
    el(s,'h2','Historia członkostwa')
    const lista=el(s,'ul')
    for(const h of (await gen({typ:'historia'})).slice().reverse())el(lista,'li',kiedy(h.czas)+' · '+nazwyRol[h.rola]+' · '+zmiany[h.typ]+(h.powod?' · '+h.powod:''))
  },
  async Powiadomienia(s){
    el(s,'h2','Powiadomienia')
    let zdarzenia,wspolna=true
    try{zdarzenia=(await one('zdarzenia')).zdarzenia}
    catch{wspolna=false;zdarzenia=(await gen({typ:'powiadomienia'})).map(z=>({...z,nowa:false}))}
    if(!zdarzenia.length)el(s,'p','Brak powiadomień.')
    for(const z of zdarzenia.slice().reverse()){
      const w=el(s,'div','','wiersz')
      el(w,'span',z.typ+' · '+kiedy(z.czas))
      if(z.nowa){
        el(w,'span','nowe','znak nowa')
        przycisk(w,'Przeczytane',async()=>{await one('zdarzenia',{nr:String(z.nr)})},'drugi')
      }
    }
    el(s,'p',wspolna?'To ta sama skrzynka co w One i Heritage. Stan przeczytania jest wspólny.':'Twoja rola nie ma panelu w One, więc lista pochodzi wprost z Genesis.','cichy')
  }
}
function dostepne(){
  const lista=['Konto','Zaproszenia','Nowa organizacja','Moje dane']
  if(!kontekst)return lista
  lista.push('Organizacja')
  if(zarzadza())lista.push('Członkowie','Zaproszenia organizacji','Relacje','Moderatorzy')
  if(kontekst.rola==='zawodnik')lista.push('Zgody')
  if(kontekst.rola==='trener')lista.push('Podopieczni')
  lista.push('Historia','Powiadomienia')
  return lista
}
async function rysuj(){
  widok.replaceChildren()
  if(!zeton)return logowanie()
  ja=await wejscie({typ:'ja'})
  srodowisko??=await surowe('wejscie',{typ:'dostawcy'})
  // Aktywny kontekst musi nadal istnieć w Genesis. Inaczej wybieramy pierwszą rolę albo żaden.
  if(!kontekst||!ja.role.some(r=>r.org===kontekst.org&&r.rola===kontekst.rola)){
    const r=ja.role.find(r=>r.org!=='platforma')
    kontekst=r?{org:r.org,rola:r.rola}:null
  }
  const org=kontekst&&ja.role.find(r=>r.org===kontekst.org)
  kto.textContent=ja.nazwa+(kontekst?' · '+nazwyRol[kontekst.rola]+' · '+org.nazwa:' · bez organizacji')
  const lista=dostepne()
  if(!lista.includes(aktywna))aktywna='Konto'
  zakladki.replaceChildren()
  for(const n of lista){
    const b=przycisk(zakladki,n+(n==='Zaproszenia'&&ja.zaproszenia.length?' ('+ja.zaproszenia.length+')':''),async()=>{aktywna=n})
    if(n===aktywna)b.setAttribute('aria-current','page')
  }
  await sekcje[aktywna](el(widok,'section'))
}
widok.setAttribute('aria-busy','true')
rysuj().catch(e=>{komunikat.textContent=e.message}).finally(()=>widok.setAttribute('aria-busy','false'))
