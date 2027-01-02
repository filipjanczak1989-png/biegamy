// Genesis Control Center Pro. Panel działa na sesji tożsamości (trasa wejscie): osoba loguje się
// dowodem od dostawcy, wybiera organizację i rolę, a każde polecenie rozstrzyga Genesis w obrębie
// tej roli. Dane sportowe nie są tu dostępne dla nikogo. Treść trafia do DOM wyłącznie jako tekst.
import {zapytaj} from '../pytanie.mjs'
import {wyborStartu,zapamietajStart} from '/wybor-startu.mjs'
import {pytanieOPomiar,roznicaZegara,roznicaZeZrodlem} from '/wybor-pomiaru.mjs'
const widok=document.getElementById('widok'),zakladki=document.getElementById('zakladki')
const komunikat=document.getElementById('komunikat'),kto=document.getElementById('kto')
let zeton=null,ja=null,kontekst=null,aktywna='Konto',srodowisko=null
// Osoba zalogowana w BiegaMy.run, która nie ma jeszcze profilu One. Dowód żyje kilka minut i tylko w pamięci strony.
let pierwsze=null,ostatniEmail=''
const sesjeOne=new Map()
// Co przeszło z BiegaMy.run, osobno dla każdej organizacji. Pytamy raz, a gdy osoba ma coś do zdecydowania, za każdym razem.
const dawna=new Map()
async function sprawdzDawna(){
  if(kontekst?.rola==='zawodnik'&&(!dawna.has(kontekst.org)||dawna.get(kontekst.org).czeka||dawna.get(kontekst.org).pytan))dawna.set(kontekst.org,await one('dawne',{typ:'stan'}).catch(()=>({jest:false})))
}
const nazwyZakresow={plan:'Plan treningowy',treningi:'Treningi i raporty',tetno:'Tętno',odczucia:'Odczucia',zywienie:'Żywienie',regeneracja:'Regeneracja',bol:'Ból i dyskomfort',wizyty:'Wizyty w studiu'}
const nazwyRol={zawodnik:'Zawodnik',trener:'Trener',wlasciciel:'Właściciel',pracownik:'Pracownik',administrator:'Administrator',klub:'Klub',operator:'Operator'}
const stanyZaproszen={oczekuje:'Czeka na odpowiedź',przyjete:'Przyjęte',odrzucone:'Odrzucone',cofniete:'Cofnięte',wygaslo:'Wygasło'}
const zmiany={'czlonkostwo.nadane':'rola nadana','czlonkostwo.odebrane':'rola odebrana'}
const grupy=[['Właściciele i administratorzy',['wlasciciel','administrator']],['Pracownicy',['pracownik']],['Trenerzy',['trener']],['Zawodnicy',['zawodnik']],['Klub',['klub']]]
const bledy={400:'Sprawdź wpisane dane.',401:'Sesja wygasła albo dostęp się zmienił. Zaloguj się ponownie.',403:'Brak uprawnień do tej operacji.',
  404:'Nie znaleziono.',502:'Druga strona nie odpowiada. Spróbuj za chwilę.',503:'Usługa chwilowo nie odpowiada. Spróbuj za chwilę.',409:'Stan zmienił się w międzyczasie albo operacja jest niedozwolona w tym stanie.',428:'Regulamin zmienił się przed chwilą. Przeczytaj go i zaakceptuj.',429:'Osiągnięto limit.',500:'Coś zepsuło się po stronie serwera. Zanim powtórzysz, sprawdź, czy zmiana już się zapisała.'}
const rolaZKodem=()=>ja.role.some(r=>srodowisko.roleWzmocnione.includes(r.rola))
const zarzadza=()=>['wlasciciel','administrator'].includes(kontekst?.rola)

function el(rodzic,tag,tekst='',klasa=''){
  const e=document.createElement(tag)
  if(tekst)e.textContent=tekst
  if(klasa)e.className=klasa
  rodzic.append(e)
  return e
}
async function surowe(typ,q={},sesja,rewizja){
  const api=document.querySelector('meta[name=one-alpha]')?.dataset.api
  const r=await fetch('/v1',{method:'POST',headers:{'content-type':'application/json',...(api?{'X-One-API':api}:{})},body:JSON.stringify({typ,q,sesja,rewizja})}).catch(()=>{throw Error('Utracono połączenie. Sprawdź stan danych po powrocie sieci, zanim ponowisz operację.')})
  if(!r.ok){
    // Brama telefonów: to urządzenie zostało odłączone. Dane z telefonu sprząta strona łączenia.
    if(r.status===403&&api&&(await r.clone().json().catch(()=>null))?.odlaczony)location.replace('/para')
    // Przy błędzie serwera przychodzi numer zgłoszenia (diagnostyka.mjs).
    const {numer,kolizje}=[409,500].includes(r.status)?await r.json().catch(()=>({})):{}
    throw Object.assign(Error((bledy[r.status]??'Operacja nie powiodła się.')+(numer?' Numer zgłoszenia: '+numer+'.':'')),{kod:r.status,...(kolizje?{kolizje}:{})})
  }
  return r.json().catch(()=>{throw Error('Nie można odczytać odpowiedzi serwera. Sprawdź stan danych przed ponowieniem operacji.')})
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
// Koniec roli, relacji albo organizacji zamyka też zgody, a tych nie da się przywrócić jednym ruchem. Pierwsze kliknięcie mówi więc tylko,
// co się stanie, i niczego nie wysyła. Cofnięcie samej zgody zostaje na jedno kliknięcie, tak samo jak jej udzielenie.
function pewny(rodzic,nazwa,skutek,tak,fn){
  const m=el(rodzic,'div','','pewny')
  const zapytaj=()=>{
    m.replaceChildren()
    const p=el(m,'p',skutek),a=el(m,'div','','akcje')
    p.id='skutek-'+(++numerSkutku)
    przycisk(a,tak,fn,'grozny').setAttribute('aria-describedby',p.id)
    const nie=el(a,'button','Zostaw bez zmian','drugi')
    nie.type='button'
    nie.addEventListener('click',()=>{zacznij().focus()})
    nie.focus()
  }
  const zacznij=()=>{
    m.replaceChildren()
    const b=el(m,'button',nazwa,'grozny')
    b.type='button'
    b.addEventListener('click',zapytaj)
    return b
  }
  return zacznij()
}
let numerSkutku=0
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
// Kod z linku zaproszenia leży za znakiem #, więc przeglądarka nie wysyła go na serwer razem z adresem strony.
const kodZLinku=()=>new URLSearchParams(location.hash.slice(1)).get('zaproszenie')??''
function wyczysc(){
  odnowiono=null
  sessionStorage.removeItem('one-tozsamosc')
  zeton=null
  ja=null
  kontekst=null
  aktywna='Konto'
  sesjeOne.clear()
  dawna.clear()
  planNaUrzadzeniu(m=>m.usunPlan())
}
let odnowiono=null
// Aplikacja otwarta z ikony zaczyna nową kartę. Połączony telefon wraca wtedy do ostatniej roli.
const ROLA_TELEFONU='one-rola-telefon'
// Numer wydania jest tylko tam, gdzie One jest aplikacją na telefon (PWA.md). Plan na urządzeniu znika razem z wyjściem z konta, a na innym
// koncie, zanim ktokolwiek go zobaczy.
const wydanie=document.querySelector('meta[name="one-wydanie"]')?.content,planNaUrzadzeniu=co=>{if(wydanie)void import('/bez-internetu.mjs').then(co).catch(()=>{})}
const zapamietaj=w=>{zeton=w.zeton;pierwsze=null;odnowiono=Date.now()}
const kontoweLogowanie=()=>srodowisko.dostawcy.find(d=>d.publiczne)
const wyloguj=async()=>{await wejscie({typ:'wyloguj'}).catch(()=>{});wyczysc();await zamknijKonto()}
const naKomputerze=()=>!!srodowisko&&kontoweLogowanie()?.publiczne.komputer===true,prywatne=()=>import('/komputer.mjs'),naSerwerze=()=>naKomputerze()&&kontoweLogowanie().publiczne.serwer===true
const narzedzia=()=>({el,pole,przycisk,pewny,kiedy,wejscie,zaloguj,komunikat:t=>{komunikat.textContent=t},zakladka:z=>{aktywna=z},
  // Po haśle od razu One, nie strona konta. Rola trenera wraca tylko z kodem z aplikacji.
  async otworz(){
    ja=await wejscie({typ:'ja'})
    const r=ja.role.find(r=>r.rola==='zawodnik')??ja.role[0]
    if(!r)return
    kontekst={org:r.org,rola:r.rola}
    await otworzOne()
  }})
const zamknijKonto=async()=>{const d=kontoweLogowanie();if(d)await (await import('/logowanie.mjs')).zakonczSesje(d.publiczne)}
async function zaloguj(d,w){
  try{zapamietaj(await surowe('wejscie',{typ:'zaloguj',dostawca:d.nazwa,dowod:w.dowod}))}
  catch(e){
    // Logowanie się udało, więc odmowa One oznacza brak profilu.
    if(e.kod!==401)throw e
    if(d.publiczne.parowanie)throw Object.assign(Error('Tego konta już nie ma albo jest zablokowane.'),{kod:403})
    // Na tym komputerze konto i profil powstają razem. Nie ma drugiego formularza z tym samym imieniem.
    if(d.publiczne.komputer){
      zapamietaj(await surowe('wejscie',{typ:'zarejestruj',dostawca:d.nazwa,dowod:w.dowod,nazwa:w.nazwa}))
      // Cele, wyzwania i buty pytają o profil z nazwą. Nazwę już znamy, a widzi go tylko właściciel, dopóki sam tego nie zmieni.
      kontekst={org:(await wejscie({typ:'ja'})).role[0].org,rola:'zawodnik'}
      await one('heritage',{typ:'profil',nazwa:w.nazwa,widok:'prywatny',klucz:klucz()}).catch(()=>{})
      return
    }
    pierwsze={dostawca:d.nazwa,dowod:w.dowod,nazwa:w.nazwa}
  }
}
// Po przeładowaniu strony osoba wraca bez hasła, dopóki trwa jej sesja w BiegaMy.run.
async function wznow(){
  srodowisko??=await surowe('wejscie',{typ:'dostawcy'})
  const d=kontoweLogowanie()
  if(!d||zeton)return
  const {pamiec,swiezyDowod}=await import('/logowanie.mjs'),w=pamiec.jest()&&await swiezyDowod(d.publiczne)
  if(w)await zaloguj(d,w)
}
// Sesja w One żyje pół godziny. Otwarta strona przedłuża ją co dziesięć minut świeżym żetonem.
async function odnow(){
  const d=srodowisko&&kontoweLogowanie()
  if(!d||!zeton||odnowiono===null||Date.now()-odnowiono<600000)return
  const {pamiec,swiezyDowod}=await import('/logowanie.mjs')
  if(!pamiec.jest())return
  const poprzednio=odnowiono
  odnowiono=Date.now()
  try{
    const w=await swiezyDowod(d.publiczne)
    if(!w)throw Object.assign(Error(),{kod:401})
    await wejscie({typ:'odnow',dostawca:d.nazwa,dowod:w.dowod}).catch(async e=>{
      // Sesja One wygasła w kieszeni, a zapamiętane logowanie nie. Otwieramy nową sesję tej samej osoby.
      if(e.kod!==401||!pamiec.naStale())throw e
      const nowy=await swiezyDowod(d.publiczne)
      if(!nowy)throw e
      await zaloguj(d,nowy)
    })
  }catch(e){
    if(e.kod!==401){odnowiono=poprzednio;return}
    wyczysc()
    await rysuj()
    komunikat.textContent=naKomputerze()?'Sesja się skończyła. Zaloguj się ponownie.':'Sesja w BiegaMy.run została zamknięta. Zaloguj się ponownie.'
  }
}
function dokumenty(rodzic,poczatek,lista=[['/regulamin','regulamin Bety',', '],['/prywatnosc','politykę prywatności',' i '],['/ograniczenia','czego One jeszcze nie robi','.']]){
  const p=el(rodzic,'p',poczatek)
  for(const [adres,nazwa,po] of lista){
    Object.assign(el(p,'a',nazwa),{href:adres,target:'_blank',rel:'noopener'})
    p.append(po)
  }
  return p
}
// Oddaje funkcję: wersja przyjętego regulaminu albo prośba o zaznaczenie zgody.
function akceptacja(s){
  dokumenty(s,'Przeczytaj ')
  const zgoda=el(el(s,'label','Akceptuję regulamin Bety'),'input')
  zgoda.type='checkbox'
  return ()=>{if(!zgoda.checked)throw Error('Zaznacz, że akceptujesz regulamin.');return srodowisko.regulamin}
}
// Pola konta BiegaMy.run. Hasło idzie z przeglądarki wprost do dostawcy logowania, serwer One go nie widzi.
function polaKonta(s,d){
  if(d.publiczne.komputer){
    const h=pole(s,'Twoje hasło'),k=ja?.wzmocnione?pole(s,'Kod z aplikacji'):null
    Object.assign(h,{type:'password',autocomplete:'current-password'})
    if(k)Object.assign(k,{inputMode:'numeric',autocomplete:'one-time-code'})
    return async()=>{const w=await (await prywatne()).dowodHaslem(d,h.value,k?.value);w.haslo=h.value;h.value='';return w}
  }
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
// Zmieniony tekst zgody albo dane sprzed pierwszego pytania. Osoba ma się o tym dowiedzieć, zanim na coś trafi.
async function pytaniaOZdrowie(s){
  const stany=Object.entries(ja.zdrowie),zmienione=stany.filter(([,v])=>v==='do-potwierdzenia').map(([k])=>k)
  const dawne=stany.some(([,v])=>v==='brak')?(await wejscie({typ:'zdrowie'})).kategorie.filter(k=>k.stan==='brak'&&k.saDane).map(k=>k.kategoria):[]
  for(const [lista,tekst] of [[zmienione,'Zmieniliśmy tekst zgody: '],[dawne,'One ma już Twoje dane, o które nie zdążyliśmy zapytać: ']])if(lista.length){
    el(s,'p',tekst+lista.map(k=>nazwyZakresow[k].toLowerCase()).join(', ')+'.')
    przycisk(s,'Zobacz i zdecyduj',async()=>{aktywna='Dane o zdrowiu'})
  }
}
async function otworzOne(){
  let w
  try{w=await wejscie({typ:'wejdz',org:kontekst.org,rola:kontekst.rola})}
  catch(e){
    if(e.kod!==403)throw e
    const {role,wzmocnione}=await wejscie({typ:'ja'})
    throw Object.assign(Error(!role.some(r=>r.org===kontekst.org&&r.rola===kontekst.rola)?'Nie masz już tej roli. Wróci, gdy przyjmiesz nowe zaproszenie.':
      !wzmocnione&&srodowisko.roleWzmocnione.includes(kontekst.rola)?'Tę rolę otwiera kod z aplikacji. Podasz go w zakładce „Kod z aplikacji”.':'Ta rola nie ma ekranu w One. Zarządzasz nią tutaj.'),{kod:403})
  }
  sessionStorage.setItem('one-wejscie',w.sesja)
  sessionStorage.setItem('one-rola',JSON.stringify(kontekst))
  if(kontoweLogowanie()?.publiczne.parowanie)localStorage.setItem(ROLA_TELEFONU,JSON.stringify(kontekst))
  const d=kontoweLogowanie()
  if(d)sessionStorage.setItem('one-tozsamosc',JSON.stringify({zeton,dostawca:{nazwa:d.nazwa,publiczne:d.publiczne}}))
  location.assign('/')
}
// Ponowne potwierdzenie osoby przed kopią danych i usunięciem konta.
function potwierdzenie(s){
  const d=kontoweLogowanie()
  if(d?.publiczne.parowanie){
    el(s,'p','Na telefonie potwierdza Cię świeże połączenie z komputerem, nie starsze niż pięć minut. Jeśli One odmówi, połącz telefon jeszcze raz kodem z BiegaMy Centrum.','cichy')
    return async uzyj=>{
      const {dowod}=await (await import('/logowanie.mjs')).dowodBiegaMy(d.publiczne)
      try{return await uzyj({dostawca:d.nazwa,dowod})}
      catch(e){throw e.kod===401?Error('Dla bezpieczeństwa połącz telefon jeszcze raz kodem z komputera i spróbuj w ciągu pięciu minut.'):e}
    }
  }
  if(d){
    // Żywe laboratorium: hasła zmyślonej osoby nikt nie zna. Potwierdza ją ten sam próbny wydawca, u którego weszła jednym kliknięciem.
    const probna=srodowisko.osobyProbne&&(async()=>{
      const o=(await surowe('wejscie',{typ:'dostawcy'})).osobyProbne.find(o=>o.email===ja.konto+'@example.test')
      return (await import('/logowanie.mjs')).dowodBiegaMy(d.publiczne,o)
    })
    if(probna)el(s,'p','Ta osoba jest zmyślona i nikt nie zna jej hasła, więc w żywym laboratorium potwierdza się sama.','cichy')
    const dowod=probna||polaKonta(s,d)
    return async uzyj=>{
      const w=await dowod()
      try{return await uzyj({dostawca:d.nazwa,dowod:w.dowod},w.haslo)}finally{await w.zakoncz()}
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
// Zgoda w intervals.icu otwiera się w nowej karcie, bo sesja tej osoby żyje tylko w pamięci tej strony. Karta powrotu
// oddaje kod kanałem widocznym wyłącznie dla tego samego adresu. Gdy kanał nie działa, kod można wkleić.
async function polaczZegarek(pytanie,udane='Połączono zegarek. Pobieramy treningi.',nieudane='Nie połączono zegarka.'){
  const karta=window.open('about:blank','_blank')
  let adres
  try{adres=(await one('zegarek',pytanie)).adres}catch(e){karta?.close();throw e}
  const znak=new URL(adres).searchParams.get('state')
  widok.replaceChildren()
  const s=el(widok,'section'),kanal=new BroadcastChannel('biegamy-zegarek')
  el(s,'h2','Zegarek')
  if(karta){karta.opener=null;karta.location=adres}
  else{
    const a=el(s,'a','Otwórz intervals.icu')
    Object.assign(a,{href:adres,target:'_blank',rel:'noopener'})
  }
  el(s,'p','Zgódź się w karcie intervals.icu i wróć tutaj.')
  const wklejony=pole(s,'Jeśli po powrocie nic się nie dzieje, wklej kod z tamtej karty')
  const {kod,stan,odmowa}=await new Promise(gotowe=>{
    kanal.onmessage=e=>{
      if(e.data?.typ!=='powrot'||e.data.stan&&e.data.stan!==znak)return
      kanal.postMessage({typ:'odebrane'})
      gotowe(e.data)
    }
    wklejony.addEventListener('input',()=>{const [k,z]=wklejony.value.trim().split('~');if(k&&z===znak)gotowe({kod:k,stan:z})})
    const b=el(s,'button','Przerwij','drugi')
    b.type='button'
    b.addEventListener('click',()=>gotowe({odmowa:true}))
  })
  kanal.close()
  if(odmowa||!kod)return nieudane
  await one('zegarek',{typ:'powrot',kod,stan})
  return udane
}
// Biegi z planu w kalendarzu intervals.icu. Osobna zgoda, bo tu dane wychodzą z One, a przy łączeniu zegarka tylko przychodzą.
function planNaZegarek(s,plan){
  el(s,'h3','Plan na zegarek')
  if(plan.blad)el(s,'p',plan.blad)
  if(plan.sprawdzamy)el(s,'p','Sprawdzamy jeszcze, czy w Twoim kalendarzu intervals.icu nie zostały dawne treningi z BiegaMy.run. Do tego czasu niczego z nich nie usuwamy.','sub')
  if(plan.niepewne)el(s,'p','W Twoim kalendarzu intervals.icu '+(plan.niepewne===1?'jest trening, który wygląda':'są treningi, które wyglądają')+' na dawne z BiegaMy.run ('+plan.niepewne+'), ale nie mamy pewności, że są nasze. Nie ruszamy ich. Jeśli któryś się powtarza, usuń go tam samodzielnie.')
  if(!plan.wlaczony){
    el(s,'p','Biegi z planu mogą same trafiać na zegarek. Zanim się zgodzisz:')
    const lista=el(s,'ul')
    for(const t of plan.ujawnienie.punkty)el(lista,'li',t)
    const q={typ:'planWlacz',ujawnienie:plan.ujawnienie.wersja},gotowe='Włączono. Biegi z planu trafią na zegarek przy najbliższej synchronizacji.'
    przycisk(s,'Zgadzam się, wysyłaj plan na zegarek',async()=>plan.prawo?(await one('zegarek',q),gotowe):polaczZegarek(q,gotowe,'Plan nie trafia na zegarek. Połączenie zegarka zostało bez zmian.'))
    return
  }
  // Wysyłka stoi. Bez powodu, bo ten ekran może widzieć ktoś obok. Decyzje są dwie: zdjąć to, co wyszło, i wznowić po przejrzeniu planu.
  if(plan.wstrzymany){
    const w=plan.wstrzymany
    el(s,'p',w.trwa?'Wysyłanie planu jest wstrzymane. Nic nowego nie trafi do intervals.icu ani na zegarek. Dalszy krok jest w „Pomoc i bezpieczeństwo”.':'Wysyłanie planu nadal stoi. Zanim je wznowisz, przejrzyj plan. Jeśli coś się zmieniło, najpierw uzgodnij go z trenerem.')
    if(w.wyslane.length){
      el(s,'p',(w.zdejmowanie?'Nadal może być w kalendarzu · ':'Wyszło wcześniej i może już być na zegarku · ')+w.wyslane.length)
      const lista=el(s,'ul')
      for(const x of w.wyslane)el(lista,'li',x.dzien+' · '+x.stan)
      el(s,'p','Nie wiemy, co pokazuje sam zegarek. Sprawdź go i nie zaczynaj treningu z tej listy.','sub')
      if(!w.zdejmowanie)przycisk(s,'Zdejmij te treningi z intervals.icu',async()=>{
        const r=await one('zegarek',{typ:'planZdejmij'})
        return r.uwaga??'Zdjęto z kalendarza intervals.icu. Zegarek usunie je przy swojej synchronizacji, więc sprawdź go.'
      })
    }
    if(!w.trwa){
      const lista=el(s,'ul')
      for(const b of w.biegi)el(lista,'li',b.dzien+' · '+b.nazwa)
      if(!w.biegi.length)el(s,'p','Na najbliższe 14 dni nie ma w planie biegów.','sub')
      pewny(s,'Wznów wysyłanie tego planu','Do intervals.icu pójdzie dokładnie ta lista, a potem dalsze zmiany planu.','Tak, wysyłaj',async()=>{await one('zegarek',{typ:'planWznow',odcisk:w.odcisk});return 'Wznowiono. Stan każdego treningu zobaczysz tutaj.'})
    }
    przycisk(s,'Przestań wysyłać plan',async()=>{const r=await one('zegarek',{typ:'planWylacz'});return 'Wyłączono. '+(r.uwaga??'Przyszłe treningi zniknęły z kalendarza intervals.icu.')},'drugi')
    return
  }
  // Trzy różne rzeczy: przyjęte przez intervals.icu, widoczne w kalendarzu i takie, przy których One i kalendarz się różnią. Żadna nie mówi, że zegarek już je ma.
  if(plan.ile)el(s,'p','Potwierdzone w kalendarzu intervals.icu · '+plan.ile+', ostatni '+plan.do+'. '+(plan.sprawdzono?'Kalendarz obejrzeliśmy '+kiedy(plan.sprawdzono)+' i zaglądamy tam co 12 godzin, więc późniejszej zmiany możesz tu jeszcze nie widzieć. ':'')+'Zegarek pobierze je przy swojej synchronizacji.')
  if(plan.wyslano)el(s,'p','Wysłane, czekają na potwierdzenie · '+plan.wyslano+'. Sprawdzamy to co kilka minut.','sub')
  if(plan.doSprawdzenia.length){
    el(s,'p','Wymaga sprawdzenia · '+plan.doSprawdzenia.length)
    const lista=el(s,'ul')
    for(const w of plan.doSprawdzenia)el(lista,'li',w.dzien+' · '+w.opis)
    el(s,'p','Jeśli to Twoja zmiana w intervals.icu, nic nie rób. Niczego tam sami nie poprawiamy.','sub')
    pewny(s,'Wyślij te treningi jeszcze raz','Zastąpimy je wersją z planu w One. Twoje zmiany w tych wpisach znikną.','Tak, wyślij jeszcze raz',
      async()=>{await one('zegarek',{typ:'planPonow'});return 'Wysłano jeszcze raz. Stan każdego treningu zobaczysz tutaj.'})
  }
  if(!plan.ile&&!plan.wyslano&&!plan.doSprawdzenia.length)el(s,'p','W planie na najbliższe 14 dni nie ma biegów do wysłania.')
  if(plan.ostatnio)el(s,'p','Ostatnia zmiana '+kiedy(plan.ostatnio)+'.','cichy')
  przycisk(s,'Przestań wysyłać plan',async()=>{
    const w=await one('zegarek',{typ:'planWylacz'})
    return 'Wyłączono. '+(w.uwaga??'Przyszłe treningi zniknęły z kalendarza intervals.icu.')
  },'drugi')
}
const zakresyModeracji={zdjecia:'Tylko zdjęcia',wszystko:'Zdjęcia i zgłoszenia'}
const nazwyZdarzen={'konto.utworzone':'utworzono profil','konto.zmienione':'zmieniono nazwę','konto.zawieszone':'zawieszono konto','konto.przywrocone':'przywrócono konto','konto.powiazane':'powiązano z logowaniem','dokument.przyjety':'przyjęto regulamin',
  'zdrowie.udzielona':'udzielono zgody na dane o zdrowiu','zdrowie.cofnieta':'cofnięto zgodę na dane o zdrowiu','zdrowie.wyczyszczone':'usunięto dane o zdrowiu',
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
    else if(pole==='zakres'||pole==='kategoria')h(r,'span',zakresyModeracji[v]??nazwyZakresow[v]??v)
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

// Droga po wyborze ze strony „Zacznij”. Krok zrobiony znika z listy, bo wynika ze stanu konta, a nie z klikania.
function drogaStartu(s){
  const w=wyborStartu()
  // Zarządzający ma jeszcze jeden krok po założeniu organizacji: kod w telefonie. Bez niego serwer nie wpuści go do danych innych osób.
  const zalozona=!!ja?.role.some(r=>r.org!=='platforma'),zKodem=!!w?.rodzaj&&!!kontoweLogowanie()
  if(!w||zalozona&&(!zKodem||ja.wzmocnione))return
  const p=el(s,'div','','droga')
  p.dataset.droga=w.id
  el(p,'p','Twój wybór','cichy')
  el(p,'h2',w.nazwa)
  const kodem=zKodem?[['Ustaw kod z aplikacji','Chroni dane osób, które Ci zaufają. Potrzebujesz telefonu z aplikacją do kodów.',!!ja?.wzmocnione,'Kod z aplikacji']]:[]
  const kroki={
    zawodnik:[['Zaloguj się i utwórz profil','Tym samym e-mailem co w BiegaMy.run.',!!ja],['Przyjmij zaproszenie','Rolę zawodnika daje zaproszenie od trenera, klubu albo BiegaMy. '+(ja?'Podaj im swój numer konta: '+ja.konto+'.':'Podasz im swój numer konta.'),false,'Zaproszenia'],['Otwórz One i ułóż pierwszy tydzień','Wybrany cel podpowiemy w profilu sportowym.',false]],
    trener:w.rodzaj?[['Zaloguj się i utwórz profil','Tym samym e-mailem co w BiegaMy.run.',!!ja],['Załóż organizację','Jako niezależny trener dostajesz od razu obie role: właściciela i trenera.',zalozona,'Nowa organizacja'],...kodem,['Zaproś zawodników','W zakładce „Zaproszenia organizacji”. Każdy sam decyduje, co Ci pokaże.',false]]
      :[['Zaloguj się i utwórz profil','Tym samym e-mailem co w BiegaMy.run.',!!ja],['Przyjmij zaproszenie','Wysyła je właściciel klubu lub studia. '+(ja?'Podaj swój numer konta: '+ja.konto+'.':'Podasz swój numer konta.'),false,'Zaproszenia']],
    studio:[['Zaloguj się i utwórz profil','Tym samym e-mailem co w BiegaMy.run.',!!ja],['Załóż organizację','Nazwa i rodzaj. Zostajesz właścicielem.',zalozona,'Nowa organizacja'],...kodem,['Dodaj zajęcia i zaproś zespół','Poprowadzi Cię lista „Uruchom studio”.',false]],
    powrot:[['Zaloguj się i utwórz profil','E-mail i hasło zostają te same.',!!ja],['Przyjmij zaproszenie','Jeśli już czeka, zobaczysz je w zakładce „Zaproszenia”.',false,'Zaproszenia'],['Sprawdź historię z BiegaMy.run','Pojawi się tutaj po dołączeniu do organizacji.',false]]
  }[w.rola],l=el(p,'ol')
  const teraz=kroki.findIndex(k=>!k[2])
  kroki.forEach(([nazwa,opis,gotowe,cel],i)=>{
    const k=el(l,'li')
    k.dataset.stan=gotowe?'gotowe':i===teraz?'teraz':'potem'
    if(i===teraz)k.setAttribute('aria-current','step')
    el(k,'b',nazwa+(gotowe?' · zrobione':''))
    el(k,'p',opis,'cichy')
    if(ja&&cel&&i===teraz)przycisk(k,{Zaproszenia:'Zobacz zaproszenia','Nowa organizacja':'Załóż organizację','Kod z aplikacji':'Ustaw kod'}[cel],async()=>{aktywna=cel})
  })
  if(!ja)Object.assign(el(el(p,'p','','cichy'),'a','Zmień wybór'),{href:'/zacznij'})
}
// Żywe laboratorium: zmyślone osoby wchodzą jednym kliknięciem, ale zwykłą drogą. Hasło i kod trafiają do próbnego wydawcy na tym komputerze,
// więc przeładowanie, Moje konto i wylogowanie działają tak samo jak u prawdziwej osoby.
function kimJestes(osoby){
  const s=el(widok,'section','','kim-jestes')
  el(s,'small','Żywe laboratorium')
  el(s,'h2','Kim dziś jesteś?')
  el(s,'p','Ludzie, treningi i studio są zmyślone. Klikaj śmiało, wszystko zostaje na tym komputerze.','cichy')
  const lista=el(s,'div','','osoby')
  for(const o of osoby){
    const karta=el(lista,'article')
    el(karta,'h3',o.nazwa)
    el(karta,'p',o.opis)
    const akcje=el(karta,'div','','akcje')
    for(const [i,w] of o.wejscia.entries())przycisk(akcje,o.wejscia.length>1?w.nazwa[0].toUpperCase()+w.nazwa.slice(1):'Wejdź',async()=>{
      // Kod z aplikacji żyje pół minuty, dlatego bierzemy świeży.
      const {osobyProbne}=await surowe('wejscie',{typ:'dostawcy'}),{email,haslo,kod}=osobyProbne.find(x=>x.email===o.email),d=kontoweLogowanie()
      const {dowodBiegaMy,pamiec}=await import('/logowanie.mjs'),dowod=await dowodBiegaMy(d.publiczne,{email,haslo,kod})
      await zaloguj(d,dowod)
      await pamiec.zapisz(dowod.odswiezenie,false)
      kontekst={org:w.org,rola:w.rola}
      try{await otworzOne()}catch(e){
        // Kto opuścił studio, nadal ma konto. Tutaj przyjmie nowe zaproszenie.
        if(e.kod!==403)throw e
        kontekst=null
        aktywna='Konto'
        return e.message
      }
      return 'Otwieram One…'
    },i?'drugi':'')
  }
}
async function odlaczTelefon(){
  await fetch('/para/odlacz',{method:'POST',headers:{'content-type':'application/json'},body:'{}'})
  location.replace('/para')
}
async function logowanie(){
  zakladki.replaceChildren()
  kto.textContent='Moje konto'
  srodowisko??=await surowe('wejscie',{typ:'dostawcy'})
  const docelowi=srodowisko.dostawcy.filter(d=>!d.laboratoryjny),operator=srodowisko.dostawcy.some(d=>d.nazwa==='operator')
  if(srodowisko.osobyProbne&&!pierwsze)return kimJestes(srodowisko.osobyProbne)
  if(naKomputerze()){kto.textContent=naSerwerze()?'Wasze prywatne BiegaMy':'Na tym komputerze';return (await prywatne()).ekranOsob(narzedzia(),widok,kontoweLogowanie())}
  if(srodowisko.laboratorium)el(widok,'p','Tryb laboratoryjny. Dane syntetyczne, logowanie próbne.','cichy')
  if(wyborStartu())drogaStartu(el(widok,'section'))
  if(pierwsze){
    const s=el(widok,'section')
    el(s,'h2','Pierwsze wejście do One')
    el(s,'p','Twoje konto BiegaMy.run działa. Nie zakładasz nowego, tworzysz tylko profil w One. E-mail i hasło pozostają bez zmian.')
    const kod=srodowisko.zaproszenia?pole(s,'Kod zaproszenia',kodZLinku()):null
    if(kod)el(s,'p','Beta jest zamknięta. Kod dostajesz od nas. Działa raz, przez 14 dni.','cichy')
    const nazwa=pole(s,'Jak mamy Cię nazywać w One?',pierwsze.nazwa)
    el(s,'p','Tę nazwę zobaczą Twój trener i organizacja. Profil nie ma żadnej roli, dopóki nie dołączysz do trenera lub klubu albo nie założysz własnej organizacji.','cichy')
    const regulamin=srodowisko.regulamin?akceptacja(s):null
    przycisk(s,'Utwórz profil One',async()=>{
      const wersja=regulamin?.()
      try{zapamietaj(await surowe('wejscie',{typ:'zarejestruj',dostawca:pierwsze.dostawca,dowod:pierwsze.dowod,nazwa:nazwa.value.trim(),...(kod?{kod:kod.value.trim()}:{}),...(wersja?{regulamin:wersja}:{})}))}
      catch(e){
        if(e.kod===428)srodowisko=await surowe('wejscie',{typ:'dostawcy'})
        if([400,428].includes(e.kod))throw e
        // Logowanie nadal jest ważne. Wystarczy poprawić kod.
        if(e.kod===403)throw Object.assign(Error('To zaproszenie jest nieważne albo już wykorzystane. Sprawdź kod albo poproś o nowy.'),{kod:403})
        pierwsze=null
        throw Object.assign(Error(e.kod===409?'Nie można utworzyć profilu: istnieje już i jest zablokowany albo w Becie zabrakło miejsc. Napisz do obsługi.':'Minęło za dużo czasu. Zaloguj się jeszcze raz.'),{kod:e.kod})
      }
      if(location.hash)history.replaceState(null,'',location.pathname)
      aktywna=PO_REGULAMINIE
      return 'Profil One gotowy. Zostały trzy pytania o dane o zdrowiu. Możesz je pominąć.'
    })
    przycisk(s,'Wróć do logowania',async()=>{pierwsze=null;await zamknijKonto()},'drugi')
    return
  }
  const konto=kontoweLogowanie()
  if(konto?.publiczne.parowanie){
    const s=el(widok,'section')
    el(s,'h2','Ten telefon jest połączony')
    el(s,'p','Nie musisz podawać hasła. Wchodzisz na konto osoby, dla której komputer wydał kod.','cichy')
    przycisk(s,'Wejdź',async()=>{
      const {dowodBiegaMy,pamiec}=await import('/logowanie.mjs')
      await zaloguj(konto,await dowodBiegaMy(konto.publiczne))
      await pamiec.zapisz('telefon',true)
    })
    przycisk(s,'Odłącz ten telefon',odlaczTelefon,'drugi')
    return
  }
  if(konto){
    const s=el(widok,'section')
    el(s,'h2','Zaloguj się kontem BiegaMy.run')
    if(srodowisko.zaproszenia&&kodZLinku())el(s,'p','Masz zaproszenie do Bety. Zaloguj się, a potem utworzysz swój profil One.')
    el(s,'p','Ten sam e-mail i hasło co w BiegaMy.run. Hasło trafia wprost do logowania BiegaMy.run, serwer One go nie widzi.','cichy')
    const dowod=polaKonta(s,konto),l=el(s,'label','Zapamiętaj mnie na tym urządzeniu'),trwale=el(l,'input')
    trwale.type='checkbox'
    el(s,'p','Nie zaznaczaj na wspólnym komputerze, na przykład w studiu.','cichy')
    const b=przycisk(s,'Zaloguj się',async()=>{
      const w=await dowod()
      try{await zaloguj(konto,w)}catch(e){await w.zakoncz();throw e}
      const {pamiec}=await import('/logowanie.mjs')
      await pamiec.zapisz(w.odswiezenie,trwale.checked)
    })
    for(const [href,tekst] of [[konto.publiczne.zmianaHasla,'Nie pamiętasz hasła? Zmień je w BiegaMy.run.'],[konto.publiczne.noweKonto,'Nie masz konta? Załóż je w BiegaMy.run.']])
      if(href)Object.assign(el(el(s,'p','','cichy'),'a',tekst),{href,rel:'noopener'})
    s.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT')b.click()})
    if(srodowisko.regulamin)dokumenty(s,'Zobacz ').className='cichy'
    Object.assign(el(el(s,'p','','cichy'),'a','Pierwszy raz w BiegaMy? Wybierz, od czego zacząć.'),{href:'/zacznij'})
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
// Zakładka, która otwiera się raz, zaraz po przyjęciu regulaminu. Na pytania wolno nie odpowiedzieć. Potem przypomina o nich dopiero ekran,
// który tych danych potrzebuje.
const PO_REGULAMINIE='Dane o zdrowiu'
const sekcje={
  async Konto(s){
    el(s,'h2',ja.nazwa)
    drogaStartu(s)
    if(ja.zdrowie)await pytaniaOZdrowie(s)
    if(!naKomputerze()){
      el(s,'p','Konto '+ja.konto+(ja.laboratoryjna?' · sesja laboratoryjna':''),'cichy')
      el(s,'p','Ten numer podaj trenerowi albo klubowi, żeby mogli Cię zaprosić.','cichy')
    }
    if(dawna.get(kontekst?.org)?.czeka)(await import('/historia.mjs')).pytanie(s,{one,el,przycisk})
    if(dawna.get(kontekst?.org)?.pytan){
      el(s,'p',(dawna.get(kontekst.org).pytan===1?'Jeden z Twoich treningów mógł':'Kilka Twoich treningów mogło')+' zapisać się dwa razy. Zajrzyj, bo wiesz to tylko Ty.')
      przycisk(s,'Sprawdź treningi ('+dawna.get(kontekst.org).pytan+')',async()=>{aktywna='Historia BiegaMy.run'})
    }
    const nazwa=pole(s,'Imię lub pseudonim',ja.nazwa)
    if(kontekst)przycisk(s,'Zapisz nazwę',async()=>{const {pseudonim}=await gen({typ:'nazwa',nazwa:nazwa.value.trim(),klucz:klucz()});return 'Zapisano. Tak widzą Cię trener, studio i organizacja.'+(pseudonim?' W społeczności występujesz jako „'+pseudonim+'”. Zmienisz to w Profilu.':'')})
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
    if(!ja.wzmocnione&&rolaZKodem()){
      el(s,'p','Role z dostępem do danych innych osób otwiera kod z aplikacji w Twoim telefonie.')
      if(kontoweLogowanie())przycisk(s,'Podaj albo ustaw kod',async()=>{aktywna='Kod z aplikacji'})
    }
    if(kontekst)przycisk(s,'Otwórz One',otworzOne)
    przycisk(s,naKomputerze()?'Wyloguj i zmień osobę':'Wyloguj',wyloguj,'drugi')
    if(!naKomputerze())await naUrzadzeniu()
  },
  // Prywatny serwer: wersja, aktualizacje, ikona na telefonie, plan bez internetu i opcjonalny Wiesław.
  async Aplikacja(s){await (await import('/na-serwerze.mjs')).sekcjaAplikacja(narzedzia(),s,{ja,zawodnik:kontekst?.rola==='zawodnik'});await naUrzadzeniu()},
  async Dom(s){await (await prywatne()).sekcjaDom(narzedzia(),s,ja)},
  async Hasło(s){await (await prywatne()).sekcjaHaslo(narzedzia(),s,kontoweLogowanie())},
  // Urządzenia obsługuje ten sam moduł co w BiegaMy.run. Tam karta jest tylko u trenerów, a tutaj potrzebuje jej każdy, kto zarządza.
  async 'Kod z aplikacji'(s){
    const d=kontoweLogowanie(),{drugiSkladnik}=await import('/logowanie.mjs')
    if(naKomputerze())return (await prywatne()).sekcjaKod(narzedzia(),s,drugiSkladnik(d.publiczne,{poKodzie:async dowod=>{await wejscie({typ:'odnow',dostawca:d.nazwa,dowod});odnowiono=Date.now()}}).auth.mfa)
    await import('/mfa.mjs')
    const M=globalThis.BM_MFA,sb=drugiSkladnik(d.publiczne,{poKodzie:async dowod=>{await wejscie({typ:'odnow',dostawca:d.nazwa,dowod});odnowiono=Date.now()}})
    el(s,'h2','Kod z aplikacji')
    if(srodowisko.osobyProbne)el(s,'p','W żywym laboratorium kod za zmyśloną osobę podaje samo laboratorium. Jeśli usuniesz jej urządzenie, wróci przy następnym uruchomieniu.','cichy')
    const stan=await M.stan(sb)
    if(M.wymagaKodu(stan)){
      el(s,'p','To konto ma już aplikację z kodami. Wpisz z niej 6 cyfr.')
      const kod=pole(s,'Kod z aplikacji')
      Object.assign(kod,{inputMode:'numeric',autocomplete:'one-time-code'})
      przycisk(s,'Potwierdź',async()=>{await sb.potwierdz(kod.value);aktywna='Konto';return 'Kod się zgadza. Wybierz rolę.'})
      return
    }
    el(s,'p','Kod chroni dane innych osób także wtedy, gdy ktoś pozna Twoje hasło.'+' Działa też przy logowaniu do BiegaMy.run.','cichy')
    const panel=el(s,'div','','mfa'),pytaj=t=>zapytaj(t)
    await M.panelBezpieczenstwa(panel,sb,{potwierdz:pytaj,komunikat:t=>{komunikat.textContent=t}}).odswiez()
  },
  // Trzy osobne decyzje. Nic nie jest zaznaczone z góry, a dalej można iść bez żadnej z nich.
  async 'Dane o zdrowiu'(s){
    const z=await wejscie({typ:'zdrowie'}),[wstep,...reszta]=z.wspolne,potem='Tego nie da się odwrócić. Jeśli chcesz je zachować, najpierw pobierz kopię w zakładce Moje dane.'
    el(s,'h2','Dane o zdrowiu')
    el(s,'p',wstep)
    const zasady=el(s,'ul')
    for(const t of reszta)el(zasady,'li',t)
    dokumenty(s,'Cały tekst: ',[['/zdrowie','zgody na dane o zdrowiu',' i '],['/prywatnosc','polityka prywatności','.']]).className='cichy'
    // Kto nie chce się na nic zgadzać, nie musi przewijać przez trzy pytania.
    if(z.kategorie.every(k=>k.stan==='brak'&&!k.saDane))przycisk(s,'Pomiń, dalej bez zgód',async()=>{aktywna='Konto'},'drugi')
    // Zapisywanie dla siebie i pokazanie trenerowi to dwie decyzje. Druga stoi od razu pod pierwszą, bo bez niej trener nie zobaczy słów zawodnika.
    // Żywienia tu nie ma, dopóki treść zgody nie zapowiada, że trener je zobaczy.
    const {trenerzy}=kontekst?.rola==='zawodnik'&&ja.regulamin!==false?await gen({typ:'zgody'}).catch(()=>({trenerzy:[]})):{trenerzy:[]}
    for(const k of z.kategorie){
      const r=el(widok,'section'),jest=['udzielona','do-potwierdzenia'].includes(k.stan),nazwa=nazwyZakresow[k.kategoria]
      el(r,'h2',k.nazwa)
      el(r,'span',{brak:'nie ma zgody',udzielona:'zgoda od '+kiedy(k.kiedy),'do-potwierdzenia':'czeka na Twoją decyzję',cofnieta:'zgoda cofnięta '+kiedy(k.kiedy)}[k.stan],'znak '+({udzielona:'tak','do-potwierdzenia':'nowa'}[k.stan]??'nie'))
      if(k.stan==='do-potwierdzenia')el(r,'p','Zmieniliśmy ten tekst. Dopóki nie zdecydujesz, nic nowego nie zapisujemy, a trener tych danych nie widzi.')
      if(!jest&&k.saDane)el(r,'p','One ma już takie dane, zapisane, zanim zapytaliśmy Cię o zgodę. Dopóki nie zdecydujesz, nic nowego nie dopisujemy, a trener ich nie widzi.')
      el(r,'p',k.oswiadczenie)
      const punkty=el(r,'ul')
      for(const t of k.punkty)el(punkty,'li',t)
      if(k.stan!=='udzielona'&&ja.regulamin!==false)przycisk(r,'Zgadzam się: '+nazwa,async()=>{
        try{await wejscie({typ:'udzielZdrowie',kategoria:k.kategoria,wersja:k.wersja,klucz:klucz()})}
        catch(e){throw e.kod===409?Object.assign(Error('Nie zapisano zgody: jej tekst właśnie się zmienił albo trwa jeszcze usuwanie poprzednich danych. Odśwież stronę i spróbuj ponownie.'),{kod:409}):e}
        return 'Zapisano zgodę: '+nazwa+'.'
      })
      if(k.stan==='udzielona'&&k.kategoria!=='zywienie')for(const t of trenerzy){
        el(r,'p',t.zakresy[k.kategoria]?'Trener '+t.nazwa+' widzi dane zapisane od chwili, gdy mu na to pozwalasz. Zmienisz to w zakładce Zgody.':'Trener '+t.nazwa+' tych danych nie widzi. To osobna decyzja i obejmie tylko nowe zapisy.')
        if(!t.zakresy[k.kategoria])przycisk(r,'Pokaż też trenerowi: '+nazwa,async()=>{
          await gen({typ:'udziel',odbiorca:t.konto,zakresy:[k.kategoria],klucz:klucz()})
          return 'Udzielono zgody. Trener zobaczy nowe zapisy: '+nazwa+'.'
        },'drugi')
      }
      if(!jest&&!k.saDane)continue
      // Usuwania nie da się cofnąć, więc jedno kliknięcie to za mało.
      const pewne=el(r,'details'),bez=jest?'Cofnij zgodę: '+nazwa:'Nie zgadzam się: '+nazwa
      el(pewne,'summary',bez)
      el(pewne,'p','Usuniemy z One wszystkie dane tego rodzaju, a zaraz potem także z kopii zapasowych. '+potem)
      przycisk(pewne,'Usuń te dane: '+nazwa,async()=>{
        const w=await wejscie({typ:'cofnijZdrowie',kategoria:k.kategoria,klucz:klucz()})
        if(k.kategoria==='odczucia'&&globalThis.BroadcastChannel){
          const kanal=new BroadcastChannel('one-odczucia')
          kanal.postMessage(ja.konto)
          kanal.close()
        }
        sesjeOne.clear()
        return w.gotowe?'Usunęliśmy te dane z One: '+nazwa+'. Z kopii zapasowych znikną za chwilę.':'Zgoda cofnięta. Usuwanie danych dokończy się automatycznie.'
      },'grozny')
    }
    const d=el(widok,'section')
    przycisk(d,'Dalej',async()=>{aktywna='Konto'})
    if(kontekst)przycisk(d,'Otwórz One',otworzOne,'drugi')
  },
  async 'Moje dane'(s){
    const m=await wejscie({typ:'mojeDane'})
    el(s,'h2','Moje dane')
    if(srodowisko.regulamin)dokumenty(s,'Zobacz ').className='cichy'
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
      'Zostaje historia ról i zgód pod losowym numerem, bez nazwy i bez powiązania z Tobą.','Kopie zapasowe są czyszczone tak samo.',naKomputerze()?'Znika też hasło. Kopii na odłączonym pendrivie BiegaMy nie zmieni, więc usuń ją samodzielnie.':'Konto BiegaMy.run działa dalej. Usuniesz je w BiegaMy.run.'])el(lista,'li',t)
    el(s,'p','Tej operacji nie da się cofnąć. Jeśli chcesz zachować dane, najpierw pobierz ich kopię.')
    const napis=pole(s,'Wpisz USUŃ KONTO')
    przycisk(s,'Usuń konto na zawsze',async()=>{
      if(napis.value.trim()!=='USUŃ KONTO')throw Error('Wpisz dokładnie: USUŃ KONTO')
      const profil=(await one('kontekst').catch(()=>null))?.konto
      const w=await potwierdz(async(q,haslo)=>{
        const wynik=await wejscie({typ:'usunKonto',konto:m.numer,...q,potwierdzenie:'USUŃ KONTO',klucz:klucz()})
        if(naKomputerze())await (await prywatne()).usunKontoKomputera(kontoweLogowanie(),haslo)
        return wynik
      })
      if(profil)await import('/slad-lokalny.mjs').then(m=>m.usunWszystkie(profil)).catch(()=>{})
      wyczysc()
      ostatniEmail=''
      await zamknijKonto()
      srodowisko=null
      return w.gotowe?'Konto One i jego dane zostały usunięte.':'Konto One zostało zamknięte. Usuwanie danych dokończy się automatycznie.'
    },'grozny')
  },
  // Konto przeniesione z BiegaMy.run albo nowa wersja regulaminu. Bez akceptacji zostają tylko ta zakładka i Moje dane.
  async Regulamin(s){
    el(s,'h2','Regulamin zamkniętej Bety')
    el(s,'p','Zanim otworzysz One, przeczytaj zasady. Swoje dane pobierzesz albo usuniesz także bez akceptacji, w zakładce Moje dane.')
    const wersja=akceptacja(s)
    przycisk(s,'Akceptuję i wchodzę',async()=>{
      try{await wejscie({typ:'przyjmij',regulamin:wersja()})}
      catch(e){
        if(e.kod!==409)throw e
        srodowisko=await surowe('wejscie',{typ:'dostawcy'})
        throw Object.assign(Error(bledy[428]),{kod:428})
      }
      aktywna=PO_REGULAMINIE
      return 'Dziękujemy. Zostały trzy pytania o dane o zdrowiu. Możesz je pominąć.'
    })
    przycisk(s,'Wyloguj',wyloguj,'drugi')
  },
  async Zaproszenia(s){
    el(s,'h2','Zaproszenia do Ciebie')
    if(!ja.zaproszenia.length)el(s,'p','Brak oczekujących zaproszeń.')
    // Po ostatnim zaproszeniu jest już tylko jeden następny krok: „Otwórz One”, a ten jest na karcie Konto.
    const ostatnie=ja.zaproszenia.length===1
    for(const z of ja.zaproszenia){
      const w=el(s,'div','','wiersz')
      el(w,'span',z.organizacja+' · '+nazwyRol[z.rola]+' · ważne do '+kiedy(z.wygasa))
      const a=el(w,'span','','akcje'),odp=tak=>wejscie({typ:'odpowiedz',org:z.org,rola:z.rola,tak,klucz:klucz()})
      przycisk(a,'Przyjmij',async()=>{await odp(true);kontekst={org:z.org,rola:z.rola};if(ostatnie)aktywna='Konto';return 'Dołączono do '+z.organizacja+'.'})
      przycisk(a,'Odrzuć',async()=>{await odp(false);return 'Odrzucono zaproszenie.'},'drugi')
    }
    el(s,'p','Przyjęcie zaproszenia nadaje tylko wskazaną rolę. Zgody na dane sportowe udzielasz osobno.','cichy')
  },
  async 'Nowa organizacja'(s){
    el(s,'h2','Załóż organizację')
    const rodzaj=wybor(s,'Rodzaj',srodowisko.rodzaje.map(r=>[r.id,r.nazwa])),id=pole(s,'Identyfikator, na przykład studio-las'),nazwa=pole(s,'Nazwa')
    const wybrany=wyborStartu()?.rodzaj
    if(srodowisko.rodzaje.some(r=>r.id===wybrany))rodzaj.value=wybrany
    el(s,'p','Zostajesz właścicielem. Niezależny trener dostaje też rolę trenera. Pakiet startowy przydziela One, bez płatności. Właściciel nie widzi danych sportowych zawodników bez ich zgody.','cichy')
    przycisk(s,'Załóż',async()=>{
      if(!/^[a-z0-9_-]{1,48}$/.test(id.value.trim())){id.focus();throw Error('Wpisz identyfikator: małe litery bez polskich znaków, cyfry i myślniki.')}
      if(!nazwa.value.trim()){nazwa.focus();throw Error('Wpisz nazwę, którą zobaczą ludzie.')}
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
    pewny(s,'Opuść organizację','Od razu stracisz dostęp do „'+o.nazwa+'”, a udzielone tu zgody wygasną. Wrócisz tylko z nowym zaproszeniem.','Tak, opuszczam',async()=>{
      await gen({typ:'opusc',klucz:klucz()})
      kontekst=null
      aktywna='Konto'
      return 'Opuszczono organizację.'
    })
    if(kontekst.rola==='wlasciciel'){
      el(s,'h3','Zamknięcie organizacji')
      el(s,'p','Możliwe, gdy nie ma w niej nikogo poza Tobą. Oczekujące zaproszenia zostaną cofnięte. Zamkniętej organizacji nie da się otworzyć ponownie.','cichy')
      pewny(s,'Zamknij organizację','Zamkniętej organizacji nie da się otworzyć ponownie.','Tak, zamykam na zawsze',async()=>{
        try{await gen({typ:'zamknijOrganizacje',klucz:klucz()})}
        catch(e){throw e.kod===409?Object.assign(Error('W organizacji są jeszcze inne osoby. Najpierw zakończ ich członkostwo albo przekaż własność.'),{kod:409}):e}
        kontekst=null
        aktywna='Konto'
        return 'Organizacja zamknięta.'
      })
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
          pewny(a,'Odbierz: '+nazwyRol[r],o.nazwa+' od razu straci tę rolę.'+(['trener','zawodnik'].includes(r)?' Skończą się też współprace i zgody, które z niej wynikały.':''),'Tak, odbieram',
            async()=>{await gen({typ:'odbierz',konto:o.konto,rola:r,powod:'decyzja zarządcy',klucz:klucz()});return 'Odebrano rolę.'})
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
        pewny(a,'Zmień trenera',nazwa(r.trener)+' od razu straci dostęp do danych tej osoby. Dla nowego trenera zgody trzeba będzie dać od nowa.','Tak, zmieniam',async()=>{
          await gen({typ:'zmienTrenera',zawodnik:r.zawodnik,z:r.trener,na:na.value,klucz:klucz()})
          return 'Zmieniono trenera. Zgody wygasły, zawodnik decyduje o nich ponownie.'
        })
      }
      pewny(a,'Rozłącz',nazwa(r.trener)+' od razu straci dostęp do danych tej osoby. Po ponownym połączeniu zgody trzeba będzie dać od nowa.','Tak, rozłączam',
        async()=>{await gen({typ:'rozlacz',zawodnik:r.zawodnik,trener:r.trener,klucz:klucz()});return 'Rozłączono.'})
    }
    const wolni=zawodnicy.filter(z=>!c.relacje.some(r=>r.zawodnik===z.konto))
    if(wolni.length&&trenerzy.length){
      el(s,'h3','Nowa relacja')
      const z=wybor(s,'Zawodnik',wolni.map(o=>[o.konto,o.nazwa])),t=wybor(s,'Trener',trenerzy.map(o=>[o.konto,o.nazwa]))
      przycisk(s,'Połącz',async()=>{
        try{await gen({typ:'polacz',zawodnik:z.value,trener:t.value,klucz:klucz()})}
        catch(e){throw e.kod===409?Object.assign(Error('Nie połączono. Ta osoba ma już trenera albo ktoś z tej pary nie jest już w organizacji. Odśwież stronę i użyj „Zmień trenera”.'),{kod:409}):e}
        return 'Połączono. Trener zobaczy dane dopiero po zgodzie zawodnika.'
      })
    }
  },
  async Zgody(s){
    const z=await gen({typ:'zgody'})
    el(s,'h2','Zgody dla trenera')
    if(!z.trenerzy.length)el(s,'p','Nie masz przypisanego trenera w tej organizacji.')
    else el(s,'p','Zgoda na dane o zdrowiu obejmuje to, co zapiszesz od tej chwili. Wcześniejszych danych trener nie zobaczy, także gdy zgodę cofniesz i dasz ponownie. Ocenę, notatkę albo zgłoszenie bólu pokażesz mu, zapisując je jeszcze raz.','cichy')
    for(const t of z.trenerzy){
      el(s,'h3',t.nazwa)
      for(const zakres of naKomputerze()?z.zakresy.filter(x=>x!=='wizyty'):z.zakresy){
        const w=el(s,'div','','wiersz'),tak=t.zakresy[zakres],bezDanych=(z.zdrowie?.[zakres]??'udzielona')!=='udzielona'
        el(w,'span',nazwyZakresow[zakres])
        el(w,'span',bezDanych&&tak?'wstrzymana':tak?'udzielona':'brak','znak '+(tak&&!bezDanych?'tak':'nie'))
        // Trener nie zobaczy czegoś, czego One bez zgody osoby nie przechowuje. Najpierw więc tamta decyzja.
        if(bezDanych&&!tak){przycisk(w,'Najpierw zgoda na zapisywanie: '+nazwyZakresow[zakres],async()=>{aktywna='Dane o zdrowiu'},'drugi');continue}
        przycisk(w,(tak?'Cofnij: ':'Udziel: ')+nazwyZakresow[zakres],async()=>{
          await gen({typ:tak?'cofnij':'udziel',odbiorca:t.konto,zakresy:[zakres],klucz:klucz()})
            .catch(e=>{throw e.kod===428?Object.assign(Error('Najpierw zdecyduj, czy One może zapisywać te dane, w zakładce Dane o zdrowiu.'),{kod:428}):e})
          return tak?'Cofnięto zgodę.':'Udzielono zgody.'
        },tak?'grozny':'')
      }
      pewny(s,'Rozłącz się z trenerem '+t.nazwa,t.nazwa+' od razu przestanie widzieć Twoje dane. Po ponownym połączeniu zgody dajesz od nowa, a wcześniejszych danych o zdrowiu trener nie zobaczy.','Tak, rozłączam',
        async()=>{await gen({typ:'rozlacz',zawodnik:ja.konto,trener:t.konto,klucz:klucz()});return 'Rozłączono.'})
    }
    if(z.doPotwierdzenia.length){
      el(s,'h3','Do ponownego potwierdzenia')
      for(const d of z.doPotwierdzenia)el(s,'p',nazwyZakresow[d.zakres]??d.zakres)
    }
    el(s,'h3','Historia zgód')
    const lista=el(s,'ul')
    for(const h of z.historia.slice(-30).reverse())el(lista,'li',kiedy(h.czas)+' · '+(nazwyZakresow[h.zakres]??h.zakres)+' · '+h.stan+' · wersja '+h.wersja)
  },
  async Zegarek(s){
    const z=await one('zegarek',{typ:'stan'}),pol=z.polaczenie
    const km=w=>w.metry===null?'bez szczegółów':(w.metry/1000).toLocaleString('pl-PL',{maximumFractionDigits:2})+' km'
    const dwie=n=>String(n).padStart(2,'0'),zegar=t=>t>=3600?Math.floor(t/3600)+':'+dwie(Math.floor(t/60)%60)+':'+dwie(t%60):Math.floor(t/60)+':'+dwie(t%60)
    const dzienPl=d=>new Date(d+'T12:00Z').toLocaleDateString('pl-PL',{weekday:'short',day:'numeric',month:'long',...(d.slice(0,4)===String(new Date().getFullYear())?{}:{year:'numeric'}),timeZone:'UTC'})
    // Czas w ruchu, jak w BiegaMy.run. Garmin wymaga podpisu z modelem przy swoich danych.
    const opis=w=>[dzienPl(w.dzien),w.rodzaj,w.metry===0?'':km(w),w.ruch||w.czas?zegar(w.ruch||w.czas):'',w.urzadzenie].filter(Boolean).join(' · ')
    el(s,'h2','Zegarek')
    if(!z.wlaczone){el(s,'p','Połączenie z zegarkiem nie jest jeszcze włączone.');return}
    if(pol?.stan!=='czynne'){
      if(pol?.blad)el(s,'p',pol.blad)
      el(s,'p','Garmin, Coros, Polar, Suunto i inne zegarki łączą się przez intervals.icu. Zanim się zgodzisz:')
      const lista=el(s,'ul')
      for(const t of z.ujawnienie.punkty)el(lista,'li',t)
      przycisk(s,'Zgadzam się i łączę zegarek',()=>polaczZegarek({typ:'polacz',ujawnienie:z.ujawnienie.wersja}))
      return
    }
    if(!pol.tu){
      el(s,'p','Twój zegarek zasila dziennik w innej organizacji.')
      przycisk(s,'Używaj go w tej organizacji',async()=>{await one('zegarek',{typ:'przelacz'});return 'Pobieramy treningi do tej organizacji.'})
    }else{
      el(s,'p',z.trwa?'Pobieramy treningi…':pol.ostatnio?'Ostatnio sprawdzono '+kiedy(pol.ostatnio)+'.':'Połączono. Pierwsze pobranie czeka w kolejce.')
      if(pol.blad)el(s,'p',pol.blad)
      if(pol.przerwaDo)el(s,'p','intervals.icu prosi o przerwę do '+kiedy(pol.przerwaDo)+'.')
      if(!pol.historia&&!z.trwa)el(s,'p','Starsza historia dociągnie się przy następnym pobraniu.','cichy')
      el(s,'p','W dzienniku: '+z.liczby.wDzienniku+' · inne dyscypliny: '+z.liczby.inne+' · bez szczegółów: '+z.liczby.bezSzczegolow)
      const a=el(s,'div','','akcje')
      przycisk(a,'Pobierz teraz',async()=>{await one('zegarek',{typ:'synchronizuj'});return 'Pobieramy treningi.'})
      przycisk(a,'Pobierz całą historię',async()=>{await one('zegarek',{typ:'historia'});return 'Pobieramy treningi z ośmiu lat.'},'drugi')
      if(z.trwa)setTimeout(()=>{if(aktywna==='Zegarek'&&widok.getAttribute('aria-busy')==='false')void rysuj().catch(()=>{})},1500)
      planNaZegarek(s,z.plan)
    }
    if(z.czekaja.length)el(s,'h3','Czekają na Twoją decyzję')
    for(const w of z.czekaja){
      const r=el(s,'div','','wiersz')
      el(r,'span',opis(w)+'. '+(w.znikla?'Tego treningu nie ma już w intervals.icu. ':'')+(w.kolizje.some(k=>k.zegar)?'Masz już podobny wpis: ':'O tej porze masz już wpis: ')+w.kolizje.map(k=>dzienPl(k.dzien)+' · '+km(k)+roznicaZegara(k)).join(', ')+'.')
      pytanieOPomiar(r,{nowy:w,podpowiedz:w.podpowiedz,el,przycisk,wybierz:wybor=>one('zegarek',{typ:'rozstrzygnij',id:w.id,wybor,dziennik:z.dziennik})})
    }
    if(z.uwagi.length){
      el(s,'h3','Zmiany w intervals.icu')
      el(s,'p','Dziennik zmienia się tylko wtedy, gdy tak wybierzesz.','cichy')
    }
    for(const w of z.uwagi)roznicaZeZrodlem(el(s,'div','','wiersz roznica'),w,{el,przycisk,wybierz:wybor=>one('zegarek',{typ:'zmiana',id:w.id,uwaga:w.uwaga,wybor,znak:w.znak,dziennik:z.dziennik})})
    if(z.ostatnie.length){
      el(s,'h3','Ostatnie treningi z zegarka')
      const lista=el(s,'ul')
      for(const w of z.ostatnie)el(lista,'li',opis(w)+(w.stan==='inna'?' · poza dziennikiem biegów':''))
    }
    el(s,'p','Rozłączenie kończy pobieranie i odwołuje dostęp w intervals.icu. Treningi, które już masz, zostają.'+(z.plan.wlaczony?' Wysłany plan zniknie z zegarka.':''),'cichy')
    przycisk(s,'Rozłącz zegarek',async()=>{
      const w=await one('zegarek',{typ:'odlacz'})
      return w.odwolane?'Rozłączono zegarek.':'Rozłączono. Odwołanie w intervals.icu ponowimy automatycznie.'
    },'grozny')
  },
  // Aplikacja pomiaru biegu na telefonie. Łączenie kodem, pytania o podobne biegi i plik z podsumowaniem, gdy telefon nie ma drogi do One.
  async Telefon(s){
    const z=await one('telefonBiegu',{typ:'stan'})
    el(s,'h2','Telefon do biegania')
    // Droga bez domysłów: One nie mierzy biegu, robi to osobna aplikacja (BRING EVERYONE HOME).
    if(naSerwerze()){
      el(s,'p','Bieg mierzy aplikacja „BiegaMy Bieg” na telefonie z Androidem, także przy zgaszonym ekranie i bez internetu. Po biegu wysyłasz go tutaj jednym przyciskiem.')
      el(s,'p',z.telefony.length?'Telefon jest połączony. Na nim „Zacznij bieg” masz na ekranie Dzisiaj.':'Najpierw zainstaluj aplikację. To wersja próbna, plik daje osoba, która prowadzi próby. Potem połącz telefon poniżej. Bez niej dodasz bieg z pliku albo ręcznie.','cichy')
    }else{
      el(s,'p','Bieg mierzy osobna aplikacja na telefon z Androidem: „BiegaMy Bieg”. Strona w przeglądarce nie utrzyma pomiaru przy zgaszonym ekranie, dlatego nie ma tu przycisku startu.')
      el(s,'p','Na telefonie otwórz „BiegaMy Bieg” i rozpocznij trening. Internet nie jest potrzebny.')
      el(s,'p','To wersja próbna. Plik do instalacji daje osoba, która prowadzi próby. Na iPhone jej nie ma. Bez niej dodasz bieg z zegarka, z pliku FIT albo ręcznie.','cichy')
    }
    // Ekran Dzisiaj pokazuje start biegu tylko tam, gdzie telefon jest połączony (pierwsze.mjs).
    if(naSerwerze())try{z.telefony.length?localStorage.setItem('one-telefon-'+ja.konto,'tak'):localStorage.removeItem('one-telefon-'+ja.konto)}catch{}
    przycisk(s,'Wróć do One',otworzOne,'drugi')
    if(!z.wlaczone){el(s,'p','Wysyłanie biegów z aplikacji pomiaru nie jest jeszcze włączone.');return}
    const km=w=>(w.metry/1000).toLocaleString('pl-PL',{maximumFractionDigits:2})+' km',dwie=n=>String(n).padStart(2,'0'),zegar=t=>t>=3600?Math.floor(t/3600)+':'+dwie(Math.floor(t/60)%60)+':'+dwie(t%60):Math.floor(t/60)+':'+dwie(t%60)
    const opis=w=>[kiedy(w.utc),w.rodzaj,km(w),zegar(w.ruch||w.czas)].join(' · ')+(w.szacowaneM?', w tym '+w.szacowaneM+' m oszacowane bez sygnału':'')+(w.jakosc==='pełna'?'':'. Jakość pomiaru: '+w.jakosc)
    if(z.czekaja.length)el(s,'h3','Czekają na Twoją decyzję')
    for(const w of z.czekaja){
      const r=el(s,'div','','wiersz')
      el(r,'span',opis(w)+(w.kolizje.some(k=>k.zegar)?'. Masz już podobny wpis: ':'. O tej porze masz już wpis: ')+w.kolizje.map(k=>new Date(k.dzien+'T12:00Z').toLocaleDateString('pl-PL',{day:'numeric',month:'long',timeZone:'UTC'})+' · '+km(k)+roznicaZegara(k)).join(', ')+'.')
      pytanieOPomiar(r,{nowy:w,podpowiedz:w.podpowiedz,el,przycisk,wybierz:wybor=>one('telefonBiegu',{typ:'rozstrzygnij',sesja:w.sesja,wybor,dziennik:z.dziennik})})
    }
    for(const t of z.telefony){
      const r=el(s,'div','','wiersz')
      el(r,'span',t.nazwa+' · połączony '+kiedy(t.od)+(t.ostatnio?', ostatnio '+kiedy(t.ostatnio):''))
      przycisk(r,'Odłącz',async()=>{await one('telefonBiegu',{typ:'odlacz',id:t.id});return 'Telefon odłączony. Zapisane biegi zostały.'},'grozny')
    }
    el(s,'h3','Dodaj bieg z pliku')
    el(s,'p','Po biegu wybierz w aplikacji „Podsumowanie do pliku” i wskaż ten plik tutaj. Bieg trafi do dziennika. Trasy w pliku nie ma, zostaje w telefonie. Ten sam bieg dodany drugi raz policzy się raz.')
    const plik=el(s,'input'),wynik=el(s,'p')
    plik.type='file';plik.accept='.json,application/json';plik.setAttribute('aria-label','Podsumowanie biegu z telefonu')
    wynik.setAttribute('role','status')
    plik.addEventListener('change',async()=>{
      const f=plik.files[0]
      if(!f)return
      try{
        const w=f.size>4000?null:await one('telefonBiegu',{typ:'plik',tekst:await f.text()})
        wynik.textContent=!w?'Ten plik nie jest podsumowaniem biegu.':w.powtorzenie&&w.stan==='zapisany'?'Ten bieg już jest w dzienniku.':{zapisany:'Bieg jest w dzienniku.',czeka:'O tej porze masz już podobny bieg. Otwórz tę kartę ponownie i zdecyduj.',duplikat:'Ten bieg masz już pod innym wpisem.',wycofany:'Ten bieg został wcześniej usunięty w telefonie.','inna-tresc':'Masz już ten bieg z innymi liczbami. Niczego nie zmieniłem.','zla-data':'Ten bieg ma datę z przyszłości. Sprawdź zegar w telefonie.'}[w.stan]
      }catch{wynik.textContent='Nie udało się odczytać podsumowania. Sprawdź, czy to plik z aplikacji BiegaMy.'}
      plik.value=''
    })
    if(z.laczenie){
      el(s,'h3',z.telefony.length?'Połącz następny telefon':'Połącz telefon')
      const lista=el(s,'ul')
      for(const t of z.ujawnienie.punkty)el(lista,'li',t)
      const miejsce=el(s,'p')
      miejsce.setAttribute('role','status')
      // Kod zostaje na ekranie, więc przycisk nie przerysowuje strony.
      const b=el(s,'button','Zgadzam się, pokaż kod')
      b.type='button'
      b.addEventListener('click',async()=>{
        b.disabled=true
        try{const k=await one('telefonBiegu',{typ:'kod',ujawnienie:z.ujawnienie.wersja})
          // Na tym samym telefonie nikt nie przepisuje kodu: aplikacja dostaje adres i kod, pyta o zgodę i dopiero wtedy się łączy.
          if(naSerwerze()&&/Android/.test(navigator.userAgent)){
            const a=el(miejsce.parentElement,'a','Połącz aplikację na tym telefonie','centrum-link');miejsce.before(a)
            a.href='intent://polacz?adres='+encodeURIComponent(location.origin)+'&kod='+encodeURIComponent(k.kod)+'#Intent;scheme=biegamy-bieg;package=run.biegamy.bieg.lab;end'
          }
          miejsce.textContent='Kod: '+k.kod+(naSerwerze()?'. Adres: '+location.origin+'. Wpisz oba w aplikacji na telefonie. Kod działa raz, do ':'. Wpisz go w aplikacji na telefonie. Działa raz, do ')+new Date(k.wygasa).toLocaleTimeString('pl-PL',{hour:'2-digit',minute:'2-digit'})+'.'}
        catch{miejsce.textContent='Nie udało się utworzyć kodu. Odśwież stronę i spróbuj ponownie.'}
        b.disabled=false
      })
    }
    if(z.ostatnie.length){
      el(s,'h3','Ostatnie biegi z telefonu')
      const l=el(s,'ul')
      for(const w of z.ostatnie)el(l,'li',opis(w))
    }
  },
  async 'Historia BiegaMy.run'(s){
    await (await import('/historia.mjs')).historia(s,await one('dawne',{typ:'stan'}),{one,el,przycisk,wybor,kiedy})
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
      // Odznaka i ukończone wyzwanie liczą się przy odczycie sportu, więc nie mają swojej godziny.
      el(w,'span',z.typ+(Number.isFinite(z.czas)?' · '+kiedy(z.czas):''))
      if(z.nowa){
        el(w,'span','nowe','znak nowa')
        przycisk(w,'Przeczytane',async()=>{await one('zdarzenia',{nr:String(z.nr)})},'drugi')
      }
    }
    el(s,'p',wspolna?'To ta sama skrzynka co w One i Heritage. Stan przeczytania jest wspólny.':'Twoja rola nie ma panelu w One, więc lista pochodzi wprost z Genesis.','cichy')
  }
}
function dostepne(){
  if(naKomputerze()){
    // Dom zamiast organizacji: nie ma kogo zapraszać ani czym zarządzać, a telefon i zegarek łączą się inną drogą.
    const l=['Konto',...(naSerwerze()?['Aplikacja']:[]),'Dom',...(kontekst?.rola==='zawodnik'?['Zgody','Telefon']:[]),...(ja.zdrowie?['Dane o zdrowiu']:[]),'Hasło',...(ja.wzmocnione||rolaZKodem()?['Kod z aplikacji']:[]),'Moje dane']
    return kontekst?[...l,'Historia','Powiadomienia']:l
  }
  const lista=['Konto','Zaproszenia','Nowa organizacja',...(ja.zdrowie?['Dane o zdrowiu']:[]),'Moje dane',...(kontoweLogowanie()&&!kontoweLogowanie().publiczne.parowanie&&(ja.wzmocnione||rolaZKodem())?['Kod z aplikacji']:[])]
  if(!kontekst)return lista
  lista.push('Organizacja')
  if(zarzadza())lista.push('Członkowie','Zaproszenia organizacji','Relacje','Moderatorzy')
  if(kontekst.rola==='zawodnik')lista.push('Zgody','Zegarek','Telefon')
  if(kontekst.rola==='zawodnik'&&dawna.get(kontekst.org)?.jest)lista.push('Historia BiegaMy.run')
  if(kontekst.rola==='trener')lista.push('Podopieczni')
  lista.push('Historia','Powiadomienia')
  return lista
}
// Instalacja, plan bez internetu i numer wydania.
let poInstalacji=null
addEventListener('one-instalacja',()=>poInstalacji?.())
async function naUrzadzeniu(){
  if(!wydanie)return
  if(document.querySelector('meta[name=one-alpha]'))return
  const [aplikacja,plan]=await Promise.all([import('/pwa.mjs'),import('/bez-internetu.mjs')]),ONE=naSerwerze()?'BiegaMy':'One',r=el(widok,'section'),miejsce=(el(r,'h2',ONE+' na tym urządzeniu'),el(r,'div'))
  poInstalacji=()=>{
    if(!miejsce.isConnected)return
    miejsce.replaceChildren()
    if(aplikacja.zainstalowana())el(miejsce,'p',ONE+' działa tu jak aplikacja.')
    else if(aplikacja.mozeInstalowac()){
      el(miejsce,'p','Możesz mieć '+ONE+' na ekranie z aplikacjami. Otwiera się wtedy na całym ekranie.')
      przycisk(miejsce,'Zainstaluj '+ONE,async()=>await aplikacja.zainstaluj()?ONE+' jest już wśród Twoich aplikacji.':'Nie zainstalowano. Możesz to zrobić później.')
    // iPad przedstawia się jak Mac, ale ma ekran dotykowy.
    }else el(miejsce,'p',/iPhone|iPad/.test(navigator.userAgent)||/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1?
      'Żeby mieć '+ONE+' jak aplikację, otwórz je w Safari, stuknij „Udostępnij”, a potem „Do ekranu początkowego”. Po otwarciu z ikony zaloguj się jeszcze raz.':
      'Żeby mieć '+ONE+' jak aplikację, otwórz menu przeglądarki i wybierz „Zainstaluj” albo „Dodaj do ekranu głównego”.')
  }
  poInstalacji()
  if(!srodowisko.planBezInternetu)plan.usunPlan()
  else if(kontekst?.rola==='zawodnik'){
    el(r,'h3','Plan bez internetu')
    if(plan.wlaczony(ja.konto)){
      const p=plan.czytajPlan()
      el(r,'p',p?'Twój plan na dwa tygodnie jest na tym urządzeniu. Stan z '+kiedy(p.zapisano)+'.':'Włączony. Plan zapisze się, gdy otworzysz swój tydzień w One.')
      przycisk(r,'Usuń plan z tego urządzenia',async()=>await plan.usunPlan()?'Usunięto plan z tego urządzenia.':'Nie potwierdzono usunięcia kopii. Ponów próbę.','drugi')
    }else{
      el(r,'p','Możesz trzymać tu swój plan na dwa tygodnie i przeczytać go bez zasięgu. Zapisujemy rodzaj treningu, dystans albo czas, odcinki i to, że trening jest zrobiony. Nie ma tam Twoich wyników, ocen, pomiarów tętna, posiłków, wiadomości ani słów trenera. Po wylogowaniu znika.')
      if(!kontoweLogowanie()||(await import('/logowanie.mjs')).pamiec.naStale())przycisk(r,'Włącz plan bez internetu',async()=>plan.wlacz(ja.konto)?'Włączono. Plan zapisze się, gdy otworzysz swój tydzień w One.':'Ta przeglądarka nie pozwala niczego zapisać.')
      else el(r,'p','Dostępne, gdy przy logowaniu zaznaczysz „'+(naSerwerze()?'Nie wylogowuj mnie na tym urządzeniu':'Zapamiętaj mnie')+'”. Nie rób tego na wspólnym komputerze.','cichy')
    }
  }
  if(!naSerwerze())el(r,'p','Wydanie '+wydanie,'cichy')
  przycisk(r,'Sprawdź, czy jest nowsze',async()=>{
    if(!await aplikacja.jestInne())return 'To jest najnowsze wydanie.'
    location.reload()
    return 'Wczytuję nowe wydanie.'
  },'drugi')
}
// Kto nie zgadza się na nowy regulamin, nadal decyduje o swoich danych: pobierze je, cofnie zgodę albo usunie konto.
const bezZgodyNaRegulamin=()=>['Regulamin',...(Object.values(ja.zdrowie??{}).some(v=>['udzielona','do-potwierdzenia'].includes(v))?['Dane o zdrowiu']:[]),'Moje dane']
async function rysuj(){
  widok.replaceChildren()
  if(!zeton)return logowanie()
  ja=await wejscie({typ:'ja'})
  planNaUrzadzeniu(m=>m.tylkoDla(ja.konto))
  srodowisko??=await surowe('wejscie',{typ:'dostawcy'})
  const bezRegulaminu=ja.regulamin===false
  if(bezRegulaminu){
    kontekst=null
    if(!bezZgodyNaRegulamin().includes(aktywna))aktywna='Regulamin'
  }
  // Aktywny kontekst musi nadal istnieć w Genesis. Inaczej wybieramy pierwszą rolę albo żaden.
  else if(!kontekst||!ja.role.some(r=>r.org===kontekst.org&&r.rola===kontekst.rola)){
    const r=ja.role.find(r=>r.org!=='platforma')
    kontekst=r?{org:r.org,rola:r.rola}:null
  }
  const org=kontekst&&ja.role.find(r=>r.org===kontekst.org)
  kto.textContent=ja.nazwa+(kontekst?' · '+nazwyRol[kontekst.rola]+' · '+org.nazwa:' · bez organizacji')
  await sprawdzDawna()
  const lista=bezRegulaminu?bezZgodyNaRegulamin():dostepne()
  if(!lista.includes(aktywna))aktywna='Konto'
  zakladki.replaceChildren()
  for(const n of lista){
    const ile=n==='Zaproszenia'?ja.zaproszenia.length:n==='Historia BiegaMy.run'?dawna.get(kontekst.org)?.pytan:0
    const b=przycisk(zakladki,n+(ile?' ('+ile+')':''),async()=>{aktywna=n})
    if(n===aktywna)b.setAttribute('aria-current','page')
  }
  await sekcje[aktywna](el(widok,'section'))
}
async function start(){
  // Strona One po przeładowaniu odsyła tutaj po nową sesję i wraca do tej samej roli. Link „Moje konto” też zachowuje rolę.
  // Z ekranu One, który potrzebuje zgody na dane o zdrowiu, link prowadzi od razu do tych pytań.
  const poPrzerwie=location.hash==='#przerwa'
  if(poPrzerwie)history.replaceState(null,'',location.pathname)
  const doOne=location.hash==='#one',oZdrowie=location.hash==='#zdrowie',oZgody=location.hash==='#zgody',oZegarek=location.hash==='#zegarek',oTelefon=location.hash==='#telefon',oDom=location.hash==='#dom',oAplikacja=location.hash==='#aplikacja',zOne=oAplikacja||oDom||doOne||oZdrowie||oZgody||oZegarek||oTelefon||location.hash==='#konto'
  if(zapamietajStart(location.hash)||zOne)history.replaceState(null,'',location.pathname)
  if(oZdrowie)aktywna='Dane o zdrowiu'
  if(oZgody)aktywna='Zgody'
  if(oZegarek)aktywna='Zegarek'
  if(oTelefon)aktywna='Telefon'
  if(oDom)aktywna='Dom'
  if(oAplikacja)aktywna='Aplikacja'
  await wznow()
  if(zOne)try{kontekst=JSON.parse(sessionStorage.getItem('one-rola')??localStorage.getItem(ROLA_TELEFONU))}catch{}
  await rysuj()
  if(doOne&&zeton&&kontekst)await otworzOne()
  if(poPrzerwie)komunikat.textContent='Kwadrans bez ruchu, więc konto się zamknęło. Wpisane pola czekają na swojego właściciela.'
  if(naKomputerze()&&!(await import('/logowanie.mjs')).pamiec.naStale())(await prywatne()).pilnujPrzerwy(async()=>{if(zeton){await wyloguj();await rysuj();komunikat.textContent='Kwadrans bez ruchu, więc konto się zamknęło.'}},{raz:false})
}
widok.setAttribute('aria-busy','true')
start().catch(async e=>{if(!widok.childElementCount)await rysuj().catch(()=>{});komunikat.textContent=e.message}).finally(()=>widok.setAttribute('aria-busy','false'))
setInterval(()=>void odnow(),30000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void odnow()})
