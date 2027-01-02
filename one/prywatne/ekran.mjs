// Ekrany trybu prywatnego: wybór osoby, hasło, odzyskanie, wspólny dom i blokada po przerwie. Wydawcą jest prywatne/konta.mjs na tym komputerze.
// Strona konta (convergence/centrum.mjs) podaje swoje narzędzia, a sama zostaje bez zmian dla pozostałych trybów.
const SPOKOJ=15*60000,OSTATNI='one-ostatnia-osoba'
const blad=(t,dodatek={})=>Object.assign(Error(t),dodatek)
async function pytaj(d,sciezka,{metoda='GET',tresc,zeton}={}){
  let r
  try{r=await fetch(d.wydawca+sciezka,{method:metoda,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000),
    headers:{'content-type':'application/json',apikey:d.klucz,...(zeton?{authorization:'Bearer '+zeton}:{})},...(tresc?{body:JSON.stringify(tresc)}:{})})}
  catch{throw blad(d.serwer?'Nie mogę połączyć się z BiegaMy. Sprawdź internet i połączenie z siecią prywatną.':'BiegaMy na tym komputerze nie odpowiada. Otwórz BiegaMy Centrum i uruchom je ponownie.')}
  const w=r.status===204?null:await r.json().catch(()=>null)
  if(!r.ok)throw blad(w?.msg||'Nie udało się. Spróbuj ponownie.',{powod:w?.error_code,kod:r.status})
  return w
}
const poleHasla=(n,rodzic,nazwa,nowe=false)=>{
  const h=n.pole(rodzic,nazwa)
  Object.assign(h,{type:'password',autocomplete:nowe?'new-password':'current-password'})
  return h
}
function dwaRazy(n,rodzic,ile,nazwa='Hasło'){
  const a=poleHasla(n,rodzic,nazwa+', co najmniej '+ile+' znaków',true),b=poleHasla(n,rodzic,'Powtórz hasło',true)
  const l=n.el(rodzic,'label','Pokaż wpisane hasło'),p=n.el(l,'input')
  p.type='checkbox'
  p.onchange=()=>{a.type=b.type=p.checked?'text':'password'}
  return ()=>{
    if([...a.value].length<ile){a.focus();throw blad('Hasło jest za krótkie. Wpisz co najmniej '+ile+' znaków.')}
    if(a.value!==b.value){b.focus();throw blad('Hasła się różnią. Wpisz je jeszcze raz.')}
    return a.value
  }
}
// Kod odzyskania widać jeden raz. Dalej idzie się dopiero po potwierdzeniu, że jest zapisany.
function pokazKod(n,rodzic,kod,dalej){
  const s=n.el(rodzic,'section','','kod-odzyskania')
  n.el(s,'h2','Zapisz kod odzyskania')
  n.el(s,'p','Gdy zapomnisz hasła, ten kod pozwoli ustawić nowe. Pokazujemy go tylko teraz.')
  n.el(s,'output',kod,'kod').setAttribute('aria-label','Kod odzyskania')
  n.el(s,'p','Przepisz go na kartkę i schowaj poza komputerem. Nikomu go nie pokazuj: kto ma ten kod, ten ustawi nowe hasło.','cichy')
  const l=n.el(s,'label','Kod jest zapisany'),t=n.el(l,'input')
  t.type='checkbox'
  n.przycisk(s,'Dalej',async()=>{if(!t.checked)throw blad('Najpierw zapisz kod i zaznacz, że to zrobione.');return dalej()})
  return s
}
const enter=(s,b)=>s.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'&&e.target.type!=='checkbox'){e.preventDefault();b.click()}})
// Własny telefon: jedna ikona i bez hasła przy każdym otwarciu. Z ikony pytanie jest od razu zaznaczone, w zwykłej przeglądarce nie.
function zostanTu(n,s,d){
  if(!d.serwer)return ()=>false
  const l=n.el(s,'label','Nie wylogowuj mnie na tym urządzeniu'),t=n.el(l,'input')
  t.type='checkbox'
  t.checked=matchMedia('(display-mode: standalone)').matches
  n.el(s,'p','Tylko na Twoim telefonie albo komputerze. Logowanie działa 30 dni od ostatniego użycia, a „Wyloguj” kończy je od razu.','cichy')
  return ()=>t.checked
}
let wybrana=null,widokOsob='lista',doZapisania=null
// n: el, pole, przycisk, komunikat, zaloguj(d, dowód), zarejestruj(nazwa). Nic tutaj nie mówi, kto jest trenerem ani kiedy kto był.
export async function ekranOsob(n,widok,dostawca){
  const d=dostawca.publiczne,stan=await pytaj(d,'/konta')
  if(doZapisania){const x=doZapisania;pokazKod(n,widok,x.kod,async()=>{doZapisania=null;await x.dalej()});return}
  if(wybrana&&!stan.konta.some(k=>k.id===wybrana))wybrana=null
  if(!stan.konta.length)widokOsob='nowa'
  const wejdz=async(login,haslo,kod,zapamietaj=false)=>{
    const {dowodBiegaMy,pamiec}=await import('/logowanie.mjs')
    const w=await dowodBiegaMy(d,{email:login,haslo,kod,zapamietaj})
    try{await n.zaloguj(dostawca,w)}catch(e){await w.zakoncz();throw e}
    await pamiec.zapisz(w.odswiezenie,zapamietaj)
    try{localStorage.setItem(OSTATNI,login.split('@')[0])}catch{}
    wybrana=null;widokOsob='lista'
    await n.otworz()
  }
  const s=n.el(widok,'section','','osoby-dom'),{osoby:przyklady}=await pytaj(d,'/przyklady')
  if(przyklady){
    n.el(s,'small','Demonstracja · dane zmyślone')
    n.el(s,'h2','Kogo chcesz zobaczyć?')
    n.el(s,'p','Klikaj śmiało. Te dane są osobno i nie mają nic wspólnego z Waszymi kontami.','cichy')
    const l=n.el(s,'div','','osoby')
    for(const o of przyklady){
      const k=n.el(l,'article');n.el(k,'h3',o.nazwa);n.el(k,'p',o.opis)
      n.przycisk(k,'Wejdź',async()=>{const o2=(await pytaj(d,'/przyklady')).osoby.find(x=>x.login===o.login);await wejdz(o2.login,o2.haslo,o2.kod)})
      n.el(k,'p','Hasło: '+o.haslo,'cichy')
    }
    return
  }
  if(widokOsob==='nowa'){
    n.el(s,'h2',stan.konta.length?'Nowe konto':'Załóż pierwsze konto')
    n.el(s,'p',d.serwer?'Konto jest tylko na Waszym prywatnym serwerze. Nie potrzebujesz e-maila, a kont może być najwyżej dwa.':'Konto jest tylko na tym komputerze. Nie potrzebujesz e-maila ani internetu.','cichy')
    const nazwa=n.pole(s,'Imię'),haslo=dwaRazy(n,s,stan.haslo),zostan=zostanTu(n,s,d)
    nazwa.maxLength=40;nazwa.autocomplete='off'
    const b=n.przycisk(s,'Załóż konto',async()=>{
      const h=haslo(),w=await pytaj(d,'/konta',{metoda:'POST',tresc:{nazwa:nazwa.value,haslo:h}})
      doZapisania={kod:w.kod,dalej:()=>wejdz(w.login,h,'',zostan())}
    })
    enter(s,b)
    if(stan.konta.length)n.przycisk(s,'Wróć',async()=>{widokOsob='lista'},'drugi')
    return
  }
  const osoba=stan.konta.find(k=>k.id===wybrana)
  if(!osoba){
    n.el(s,'h2','Kto teraz korzysta z BiegaMy?')
    const l=n.el(s,'div','','osoby')
    for(const k of stan.konta){const b=n.przycisk(l,k.nazwa,async()=>{wybrana=k.id},'osoba');b.dataset.osoba=k.id}
    if(stan.miejsca)n.przycisk(s,'Załóż konto dla kolejnej osoby',async()=>{widokOsob='nowa'},'drugi')
    return
  }
  if(widokOsob==='odzyskaj'){
    n.el(s,'h2','Nowe hasło: '+osoba.nazwa)
    n.el(s,'p','Wpisz kod odzyskania zapisany przy zakładaniu konta. Myślniki i wielkość liter nie mają znaczenia.')
    const kod=n.pole(s,'Kod odzyskania'),haslo=dwaRazy(n,s,stan.haslo,'Nowe hasło')
    kod.autocomplete='off'
    const b=n.przycisk(s,'Ustaw nowe hasło',async()=>{
      const h=haslo(),w=await pytaj(d,'/odzyskaj',{metoda:'POST',tresc:{konto:osoba.id,kod:kod.value,haslo:h}})
      doZapisania={kod:w.kod,dalej:()=>wejdz(osoba.login,h,'')}
    })
    enter(s,b)
    n.el(s,'p',d.serwer?'Nie masz kodu? Nowy może wydać tylko osoba, która opiekuje się serwerem. Zaczyna działać po dobie, a właściciel konta zobaczy o nim ślad.':'Nie masz kodu? W BiegaMy Centrum, w części „Diagnostyka techniczna”, jest „Nie pamiętam hasła i nie mam kodu”. Kod wydany w ten sposób zaczyna działać po dobie, a właściciel konta zobaczy o nim ślad.','cichy')
    n.przycisk(s,'Wróć',async()=>{widokOsob='lista'},'drugi')
    return
  }
  n.el(s,'h2',osoba.nazwa)
  const haslo=poleHasla(n,s,'Hasło'),lk=n.el(s,'details'),kod=(n.el(lk,'summary','Mam też kod z aplikacji w telefonie'),n.pole(lk,'Kod z aplikacji'))
  lk.className='kod-z-telefonu'
  Object.assign(kod,{inputMode:'numeric',autocomplete:'one-time-code'})
  const zostan=zostanTu(n,s,d)
  const b=n.przycisk(s,'Wejdź',async()=>{
    try{await wejdz(osoba.login,haslo.value,kod.value,zostan())}
    catch(e){
      if(e.kodPotrzebny){lk.open=true;kod.focus();throw blad('To konto pyta też o kod z aplikacji w telefonie.')}
      haslo.value='';haslo.focus()
      throw e
    }
  })
  enter(s,b)
  n.przycisk(s,'To nie ja',async()=>{wybrana=null},'drugi')
  n.przycisk(s,'Nie pamiętam hasła',async()=>{widokOsob='odzyskaj'},'drugi')
  setTimeout(()=>haslo.focus())
}
const CO={'konto-zalozone':'założono konto','haslo-zmienione':'zmieniono hasło','odzyskano-kodem':'ustawiono nowe hasło kodem odzyskania','nowy-kod-odzyskania':'wydano nowy kod odzyskania','kod-wydany-przy-komputerze':'nowy kod odzyskania wydano w Centrum, bez znajomości hasła','kod-z-centrum-skasowany':'kod wydany w Centrum skasowany, bo ktoś wszedł dobrym hasłem',
  'piec-nieudanych-prob':'pięć nieudanych prób hasła','kody-wlaczone':'włączono kod z aplikacji','kody-wylaczone':'wyłączono kod z aplikacji'}
const swiezy=async d=>{const w=await (await import('/logowanie.mjs')).swiezyDowod(d);if(!w)throw blad('Sesja się skończyła. Zaloguj się ponownie.',{kod:401});return w.dowod}
export async function sekcjaHaslo(n,s,dostawca){
  const d=dostawca.publiczne
  n.el(s,'h2','Hasło')
  const obecne=poleHasla(n,s,'Obecne hasło'),nowe=dwaRazy(n,s,10,'Nowe hasło')
  n.przycisk(s,'Zmień hasło',async()=>{
    const h=nowe()
    await pytaj(d,'/user',{metoda:'PUT',tresc:{obecne:obecne.value,password:h},zeton:await swiezy(d)})
    return 'Hasło zmienione. Pozostałe otwarte okna tego konta zostały wylogowane.'
  })
  const r=n.el(s.parentElement,'section')
  n.el(r,'h2','Kod odzyskania')
  n.el(r,'p','Nowy kod unieważnia poprzedni.','cichy')
  const h=poleHasla(n,r,'Twoje hasło'),miejsce=n.el(r,'div')
  const b=n.el(r,'button','Wydaj nowy kod','drugi')
  b.type='button'
  b.onclick=async()=>{
    b.disabled=true;n.komunikat('')
    try{
      const {kod}=await pytaj(d,'/nowy-kod',{metoda:'POST',tresc:{obecne:h.value},zeton:await swiezy(d)})
      h.value='';miejsce.replaceChildren()
      n.el(miejsce,'output',kod,'kod').setAttribute('aria-label','Kod odzyskania')
      n.el(miejsce,'p','Przepisz go teraz. Po wyjściu z tej strony nie pokażemy go drugi raz.')
    }catch(e){n.komunikat(e.message)}
    b.disabled=false
  }
  const z=n.el(s.parentElement,'section'),{zdarzenia}=await pytaj(d,'/zdarzenia',{zeton:await swiezy(d)}),l=(n.el(z,'h2','Co działo się z kontem'),n.el(z,'ul'))
  for(const x of zdarzenia.slice(-12).reverse())n.el(l,'li',n.kiedy(x.czas)+' · '+(CO[x.co]??x.co))
}
// Kto kogo prowadzi. Zgody są osobną decyzją w zakładce Zgody.
export async function sekcjaDom(n,s,ja){
  const w=await n.wejscie({typ:'dom'}),moj=w.trener,inni=w.osoby.filter(o=>o.konto!==moj?.konto)
  n.el(s,'h2','Dom')
  for(const o of w.prosza){
    const k=n.el(s,'div','','wiersz')
    n.el(k,'span',o.nazwa+' prosi, żebyś prowadził lub prowadziła treningi.')
    n.przycisk(k,'Zgadzam się',async()=>{await n.wejscie({typ:'domOdpowiedz',od:o.konto,tak:true});n.zakladka('Kod z aplikacji');return 'Jesteś trenerem: '+o.nazwa+'. Rolę trenera otwiera kod z aplikacji w telefonie. Ustaw go teraz.'})
    n.przycisk(k,'Nie teraz',async()=>{await n.wejscie({typ:'domOdpowiedz',od:o.konto,tak:false});return 'Odmówiono.'},'drugi')
  }
  n.el(s,'h3','Twój trener')
  if(moj){
    const k=n.el(s,'div','','wiersz')
    n.el(k,'span',moj.nazwa)
    n.przycisk(k,'Wybierz, co trener widzi',async()=>{n.zakladka('Zgody')})
    n.pewny(s,'Zakończ współpracę',moj.nazwa+' od razu przestanie widzieć Twoje dane. Dziennik zostaje u Ciebie.','Tak, kończę',async()=>{await n.wejscie({typ:'domZakoncz',druga:moj.konto});return 'Współpraca zakończona.'})
  }else if(!inni.length)n.el(s,'p','Nie ma tu jeszcze drugiego konta. Biegasz samodzielnie i wszystko działa.')
  else{
    n.el(s,'p','Biegasz samodzielnie. Możesz poprosić drugą osobę, żeby układała Twoje treningi. Zobaczy tylko to, na co pozwolisz.')
    for(const o of inni){
      const k=n.el(s,'div','','wiersz'),czeka=w.prosisz.includes(o.konto)
      n.el(k,'span',o.nazwa+(czeka?' · prośba czeka na odpowiedź':''))
      if(czeka)n.przycisk(k,'Wycofaj prośbę',async()=>{await n.wejscie({typ:'domCofnij'});return 'Wycofano prośbę.'},'drugi')
      else n.przycisk(k,'Poproś o prowadzenie',async()=>{await n.wejscie({typ:'domPopros',kogo:o.konto});return 'Prośba czeka. '+o.nazwa+' zobaczy ją po zalogowaniu, w zakładce Dom.'})
    }
  }
  if(w.prowadzisz.length){
    n.el(s,'h3','Prowadzisz')
    for(const o of w.prowadzisz){
      n.el(s,'p',o.nazwa)
      n.pewny(s,'Przestań prowadzić: '+o.nazwa,'Stracisz dostęp do danych tej osoby. Jej dziennik i historia planów zostają u niej.','Tak, kończę',async()=>{await n.wejscie({typ:'domZakoncz',druga:o.konto});return 'Współpraca zakończona.'})
    }
  }
}
// Kod z aplikacji. Wystarcza jeden telefon: gdy zginie, kod odzyskania hasła wyłącza też te kody.
export async function sekcjaKod(n,s,mfa){
  const wynik=async p=>{const w=await p;if(w.error)throw blad(w.error.message);return w.data}
  const lista=((await wynik(mfa.listFactors())).all??[]).filter(f=>f.status==='verified')
  n.el(s,'h2','Kod z aplikacji')
  n.el(s,'p',lista.length?'Włączony. Przy logowaniu podajesz hasło i kod z telefonu.':'Rola trenera pokazuje dane drugiej osoby, dlatego oprócz hasła otwiera ją kod z Twojego telefonu. Kody działają bez internetu.')
  for(const f of lista){
    const w=n.el(s,'div','','wiersz')
    n.el(w,'span',f.friendly_name+' · dodano '+n.kiedy(Date.parse(f.created_at)))
    n.pewny(w,'Usuń','Rola trenera zamknie się, dopóki nie dodasz nowego telefonu.','Tak, usuń',async()=>{await wynik(mfa.unenroll({factorId:f.id}));return 'Usunięto.'})
  }
  n.el(s,'p','Gdy zgubisz telefon, wybierz na ekranie hasła „Nie pamiętam hasła”. Kod odzyskania wyłączy też kody z aplikacji.','cichy')
  const miejsce=n.el(s,'div'),b=n.el(miejsce,'button',lista.length?'Dodaj drugi telefon':'Dodaj telefon')
  b.type='button'
  b.onclick=async()=>{
    b.disabled=true;n.komunikat('')
    try{
      const f=await wynik(mfa.enroll({friendlyName:'Telefon '+(lista.length+1)}))
      miejsce.replaceChildren()
      const l=n.el(miejsce,'ol','','kroki')
      n.el(l,'li','Zainstaluj w telefonie aplikację do kodów, na przykład Google Authenticator, Microsoft Authenticator albo Aegis.')
      n.el(l,'li','Zeskanuj w niej ten kod.')
      Object.assign(n.el(miejsce,'img','','mfa-qr'),{src:f.totp.qr_code,alt:'Kod do zeskanowania telefonem',width:200,height:200})
      n.el(miejsce,'p','Nie możesz zeskanować? Wpisz w aplikacji ten klucz:','cichy')
      n.el(miejsce,'code',f.totp.secret,'mfa-klucz')
      const kod=n.pole(miejsce,'Sześć cyfr z telefonu')
      Object.assign(kod,{inputMode:'numeric',autocomplete:'one-time-code',maxLength:7})
      const ok=n.przycisk(miejsce,'Potwierdź',async()=>{
        const id=(await wynik(mfa.challenge({factorId:f.id}))).id
        await wynik(mfa.verify({factorId:f.id,challengeId:id,code:kod.value}))
        n.zakladka('Konto')
        return 'Telefon dodany. Rola trenera jest otwarta: wybierz „Przełącz”.'
      })
      enter(miejsce,ok)
      kod.focus()
    }catch(e){n.komunikat(e.message);b.disabled=false}
  }
}
export async function dowodHaslem(dostawca,haslo,kod=''){
  const {dowodBiegaMy}=await import('/logowanie.mjs'),u=await pytaj(dostawca.publiczne,'/user',{zeton:await swiezy(dostawca.publiczne)})
  return dowodBiegaMy(dostawca.publiczne,{email:u.email,haslo,kod})
}
export const usunKontoKomputera=async(dostawca,haslo)=>pytaj(dostawca.publiczne,'/user',{metoda:'DELETE',tresc:{obecne:haslo},zeton:await swiezy(dostawca.publiczne)})
export const ostatnia=()=>{try{return localStorage.getItem(OSTATNI)}catch{return null}}
export const wskaz=id=>{wybrana=id}
// Kwadrans bez ruchu zamyka sesję. Niezapisane pola zostają zaszyfrowane dla właściciela (szkic-pol.mjs) i druga osoba ich nie zobaczy.
export function pilnujPrzerwy(zamknij,{po=SPOKOJ,teraz=Date.now,raz=true}={}){
  let ruch=teraz(),koniec=false
  for(const t of ['pointerdown','keydown','wheel','touchstart'])addEventListener(t,()=>{ruch=teraz()},{capture:true,passive:true})
  const sprawdz=()=>{if(!koniec&&teraz()-ruch>=po){koniec=raz;ruch=teraz();void zamknij()}}
  const z=setInterval(sprawdz,15000)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)sprawdz()})
  return ()=>clearInterval(z)
}
