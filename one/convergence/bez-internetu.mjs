// Strona bez sieci nie może sięgać po inne moduły, więc pytanie ma u siebie.
const zapytaj=tekst=>new Promise(ok=>{
  const d=document.createElement('dialog'),p=document.createElement('p')
  d.className='one-pytanie';p.textContent=tekst;d.append(p);document.body.append(d)
  let w=false
  for(const [napis,v] of [['Tak, usuń',true],['Anuluj',false]]){const b=document.createElement('button');b.type='button';b.textContent=napis;b.onclick=()=>{w=v;d.close()};d.append(b,' ')}
  d.onclose=()=>{d.remove();ok(w)}
  d.showModal()
})
// Alfa korzysta z osobnej zgody przy planie i szyfrowanego formatu 3.
// Format 1 i ustawienie w Moim koncie pozostają dla wersji poza Alfą.
const KLUCZ='one-plan-bez-internetu',DOBA=86400000,DNI=14,SWIEZY=60000,LIMIT=60000
const ODMOWA='one-plan-wylaczony'
const trwale=()=>!!globalThis.window&&alfa()==='tak'
const wyczysc=()=>{try{localStorage.removeItem(KLUCZ)}catch{}}
const WSPOLNE='one-wspolne-urzadzenie'
// Jedna transakcja obejmuje wybór prywatności i wszystkie zaszyfrowane szkice.
// localStorage jest tylko lustrem zgodności. Nie przywracamy stamtąd usuniętych wpisów.
const prefiksKopii='one-szkic-1-'
function pierwszaKopia(){
  const stan={wspolne:wspolne(),kopie:{}}
  if(!stan.wspolne)for(const id of Object.keys(localStorage)){
    if(!/^one-szkic-1-[a-f0-9]{64}(-[a-f0-9]{8})?$/.test(id))continue
    try{
      const {iv,dane,doKiedy}=JSON.parse(localStorage.getItem(id))
      if(/^[a-f0-9]{24}$/.test(iv)&&/^[a-f0-9]{32,23800}$/.test(dane)&&Number.isSafeInteger(doKiedy))
        stan.kopie[id]=JSON.stringify({iv,dane,doKiedy})
    }catch{}
  }
  return stan
}
function lustro(stan){
  if(stan.wspolne){
    wyczysc()
    localStorage.setItem(WSPOLNE,'1')
  }
  for(const id of Object.keys(localStorage))if(id.startsWith(prefiksKopii)&&!Object.hasOwn(stan.kopie,id))localStorage.removeItem(id)
  if(!stan.wspolne){
    for(const [id,dane] of Object.entries(stan.kopie))if(localStorage.getItem(id)!==dane)localStorage.setItem(id,dane)
    localStorage.removeItem(WSPOLNE)
  }
}
export function transakcjaKopii(zmien=()=>{}){
  return new Promise((ok,blad)=>{
    const req=indexedDB.open('one-ochrona-wpisu',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('ochrona')
    req.onerror=()=>blad(req.error)
    req.onsuccess=()=>{
      const db=req.result
      let tx,problem,stan,przed
      try{
        tx=db.transaction('ochrona','readwrite',{durability:'strict'})
        if(tx.durability!=='strict')throw Error('Brak potwierdzenia trwałości')
        const sklep=tx.objectStore('ochrona'),czytaj=sklep.get('stan')
        tx.oncomplete=()=>ok(stan.wspolne)
        tx.onabort=()=>{
          // Nie pokazuj niezatwierdzonego zapisu i nie cofaj wyboru urządzenia wspólnego.
          try{if(przed&&!wspolne())lustro(przed)}catch{}
          blad(problem??tx.error??Error('Brak zapisu'))
        }
        czytaj.onsuccess=()=>{
          try{
            stan=czytaj.result??pierwszaKopia()
            // Starsza karta mogła wyłączyć kopie. Nigdy nie odwołuj tej decyzji samym odczytem.
            if(wspolne())stan.wspolne=true
            if(stan.wspolne)stan.kopie={}
            for(const [id,zapis] of Object.entries(stan.kopie))
              if(JSON.parse(zapis).doKiedy<=Date.now())delete stan.kopie[id]
            // Brak pola oznacza pierwsze przejście z wersji sprzed trwałego planu.
            // null to zatwierdzone usunięcie, również gdy przeglądarka zwróci stare lustro.
            if(trwale()&&!Object.hasOwn(stan,'plan')){
              const stary=localStorage.getItem(KLUCZ)
              let w
              try{w=JSON.parse(stary)}catch{}
              stan.plan=w?.w===3&&stary.length<=LIMIT&&['id','publiczny','sejf','kopia','konto','org','iv','ivPlanu','k'].every(n=>typeof w[n]==='string'&&w[n])?stary:null
            }
            // Po awarii lustro może zawierać odmowę dla wcześniejszej zgody.
            // Nowe włączenie ma świeże, losowe id. Tylko odpowiadająca mu odmowa zamyka tę kopię.
            if(stan.wspolne||stan.plan&&localStorage.getItem(ODMOWA)===JSON.parse(stan.plan).id)stan.plan=null
            przed=structuredClone(stan)
            zmien(stan)
            if(stan.wspolne)stan.kopie={}
            if(stan.wspolne)stan.plan=null
            lustro(stan)
            sklep.put(stan,'stan')
          }catch(e){problem=e;tx.abort()}
        }
      }catch(e){blad(e)}
      finally{db.close()}
    }
  })
}
async function sprawdzPrywatnosc(k=null){
  if(!globalThis.window||alfa()!=='tak')return true
  try{
    return !await transakcjaKopii(stan=>{
      const w=JSON.parse(stan.plan??'null')
      if(w&&(k&&!tenSam(k,w)||!Number.isFinite(w.zapisano)||Date.now()-w.zapisano>=DNI*DOBA||w.zapisano-Date.now()>DOBA))stan.plan=null
      if(!stan.plan)wyczysc()
      else if(localStorage.getItem(KLUCZ)!==stan.plan)localStorage.setItem(KLUCZ,stan.plan)
    })
  }catch{return false}
}
function alfa(){
  const d=globalThis.document
  return d?.querySelector?.('meta[name=one-plan-alpha]')?.content??
    (d?.documentElement?.hasAttribute?.('data-alpha-offline')||d?.querySelector?.('meta[name=one-alpha]')?'nie':null)
}
export function wspolne(){
  try{return localStorage.getItem(WSPOLNE)==='1'}catch{return true}
}
const magazyn=()=>{try{
  if(wspolne()||alfa()==='nie'){wyczysc();return null}
  return localStorage
}catch{return null}}
function odczyt(){
  try{
    const w=JSON.parse(magazyn()?.getItem(KLUCZ))
    if(alfa()==='tak'){
      if(w?.w===1)usunPlan()
      if(trwale()&&w?.id&&localStorage.getItem(ODMOWA)===w.id)return null
      if(w?.w!==3||!['id','publiczny','sejf','kopia','konto','org','iv','ivPlanu','k'].every(n=>typeof w[n]==='string'&&w[n]))return null
      return w
    }
    return w?.w===1&&typeof w.konto==='string'?w:null
  }catch{return null}
}
function zapis(w){
  const t=JSON.stringify(w)
  if(t.length>LIMIT)return false
  try{magazyn().setItem(KLUCZ,t);return localStorage.getItem(KLUCZ)===t}catch{return false}
}
export async function usunPlan(){
  let id
  try{id=JSON.parse(localStorage.getItem(KLUCZ))?.id}catch{}
  wyczysc()
  if(!globalThis.window||!alfa())return true
  try{
    // Do zakończenia transakcji (także po błędzie) zamknij dostęp w każdej karcie.
    if(id)localStorage.setItem(ODMOWA,id)
    await transakcjaKopii(stan=>{stan.plan=null;wyczysc()})
    return true
  }catch{return false}
}
export const wlaczony=konto=>odczyt()?.konto===konto
export const wlacz=konto=>!alfa()&&zapis({w:1,konto})
// Inna osoba na tym samym urządzeniu: ślad po poprzedniej znika, zanim cokolwiek zobaczy.
export const tylkoDla=konto=>{
  const w=odczyt()
  if(w&&w.konto!==konto)return usunPlan()
  if(trwale())return transakcjaKopii(stan=>{
    if(stan.plan&&JSON.parse(stan.plan).konto!==konto){stan.plan=null;wyczysc()}
  }).then(()=>true).catch(()=>false)
}
const dzien=ms=>new Date(ms).toLocaleDateString('sv-SE',{timeZone:'Europe/Warsaw'})
const dodaj=(d,n)=>new Date(Date.parse(d)+n*DOBA).toISOString().slice(0,10)

// wymus: trening właśnie wstrzymano albo zwolniono, więc kopia sprzed chwili mówi nieprawdę.
export async function odswiezPlan(k,api,{teraz=Date.now(),wymus=false,odcinki=()=>import('/odcinki.mjs')}={}){
  const {konto,org,nazwa}=k
  if(alfa())return polacz(k,api)
  tylkoDla(konto)
  const w=odczyt()
  if(!w||!wymus&&w.plan?.org===org&&teraz-w.plan.zapisano<SWIEZY&&teraz>=w.plan.zapisano)return false
  const {celBiegu,czasPlanu,rozpisz}=await odcinki(),od=dzien(teraz),koniec=dodaj(od,DNI-1),dni=Object.fromEntries(Array.from({length:DNI},(_,i)=>[dodaj(od,i),[]]))
  const pierwszy=await api('tydzienPlanu',{}),tygodnie=[pierwszy]
  for(let t=dodaj(pierwszy.od,7);t<=koniec;t=dodaj(t,7))tygodnie.push(await api('tydzienPlanu',{od:t}))
  for(const j of tygodnie.flatMap(t=>t.jednostki))dni[j.data]?.push({co:[j.typ,j.minuty?j.minuty+' min':celBiegu(j.metry,czasPlanu(j))].filter(Boolean).join(' · '),
    ...(j.odcinki?{odcinki:rozpisz(j.odcinki).opis}:{}),...(j.opis?{opis:true}:{}),...(j.stan==='wykonany'?{zrobione:true}:{}),...(j.wstrzymany?{wstrzymany:true}:{})})
  // Osoba mogła to w międzyczasie wyłączyć albo wyjść.
  return wlaczony(konto)&&zapis({w:1,konto,plan:{org,klub:nazwa,zapisano:teraz,dni}})
}
export function czytajPlan(teraz=Date.now()){
  if(alfa()){aktualna(teraz);return null}
  const p=odczyt()?.plan
  if(!p)return null
  if(!Number.isFinite(p.zapisano)||teraz-p.zapisano>DNI*DOBA||p.zapisano-teraz>DOBA){usunPlan();return null}
  return {klub:p.klub,zapisano:p.zapisano,dni:Object.entries(p.dni).filter(([d])=>d>=dzien(teraz)).sort(([a],[b])=>a<b?-1:1)}
}

// Alfa. Klucz publiczny pozwala odświeżać plan bez poznania hasła.
// Klucz prywatny i treść są szyfrowane oddzielnie. Brak sesji i hasła w magazynie.
const rsa={name:'RSA-OAEP',hash:'SHA-256'}
const tekst=s=>new TextEncoder().encode(s)
const los=n=>crypto.getRandomValues(new Uint8Array(n))
const kod=b=>btoa(Array.from(new Uint8Array(b),v=>String.fromCharCode(v)).join(''))
const bajty=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const aes={name:'AES-GCM',length:256}
const dane=(w,iv)=>({name:aes.name,iv:bajty(iv),additionalData:tekst(JSON.stringify([w.w,w.id,w.konto,w.org,w.publiczny]))})
async function zHasla(haslo,w){
  const k=await crypto.subtle.importKey('raw',tekst(haslo),'PBKDF2',false,['deriveKey'])
  return crypto.subtle.deriveKey({name:'PBKDF2',salt:bajty(w.id),iterations:600000,hash:'SHA-256'},k,aes,false,['wrapKey','unwrapKey'])
}
export async function zgoda({konto,org},haslo){
  if(haslo.trim().length<12)throw Error('Użyj co najmniej 12 znaków.')
  const para=await crypto.subtle.generateKey({...rsa,modulusLength:2048,publicExponent:new Uint8Array([1,0,1])},true,['encrypt','decrypt'])
  const w={w:3,konto,org,id:kod(los(16)),iv:kod(los(12)),publiczny:kod(await crypto.subtle.exportKey('spki',para.publicKey))}
  w.sejf=kod(await crypto.subtle.wrapKey('pkcs8',para.privateKey,await zHasla(haslo,w),dane(w,w.iv)))
  return w
}
async function zamknij(w,plan){
  const klucz=await crypto.subtle.generateKey(aes,true,['encrypt'])
  const pub=await crypto.subtle.importKey('spki',bajty(w.publiczny),rsa,false,['wrapKey'])
  const ivPlanu=kod(los(12)),k=kod(await crypto.subtle.wrapKey('raw',klucz,pub,rsa))
  const kopia=kod(await crypto.subtle.encrypt(dane(w,ivPlanu),klucz,tekst(JSON.stringify(plan))))
  return {...w,ivPlanu,k,kopia,zapisano:plan.zapisano}
}
export function aktualna(teraz=Date.now()){
  const w=odczyt()
  if(!w)return null
  if(!Number.isFinite(w.zapisano)||teraz-w.zapisano>=DNI*DOBA||w.zapisano-teraz>DOBA){
    usunPlan()
    return null
  }
  return w
}
export async function otworz(haslo,teraz=Date.now()){
  if(!await sprawdzPrywatnosc())return null
  const w=aktualna(teraz)
  if(!w)return null
  const klucz=await crypto.subtle.unwrapKey('pkcs8',bajty(w.sejf),await zHasla(haslo,w),dane(w,w.iv),rsa,false,['unwrapKey'])
  const k=await crypto.subtle.unwrapKey('raw',bajty(w.k),klucz,rsa,aes,false,['decrypt'])
  const p=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt(dane(w,w.ivPlanu),k,bajty(w.kopia))))
  if(aktualna(teraz)?.kopia!==w.kopia||p.zapisano!==w.zapisano)return null
  return p
}
const rodzaje=new Set(['Spokojny bieg','Rytmy','Bieg ciągły','Długi bieg','Interwały','Progresja','Podbiegi','Fartlek','Trening mieszany','Rower','Trening siłowy','Spacer','Pływanie','Joga i mobilność','Narty','Ergometr','Orbitrek','Inna aktywność','Dzień wolny'])
function jednostka(j,m){
  const typ=rodzaje.has(j.typ)?j.typ:'Trening'
  const odcinki=j.odcinki?.map(({strefa,kadencja,...reszta})=>reszta)
  const czas=m.czasPlanu({odcinki})
  const cel=Number.isSafeInteger(j.minuty)?j.minuty+' min':m.celBiegu(Number.isSafeInteger(j.metry)?j.metry:null,czas)
  const pora=['rano','w południe','wieczorem'].includes(j.pora)?j.pora:null
  return {...(pora?{pora}:{}),co:[typ,cel,pora].filter(Boolean).join(' · '),...(odcinki?{odcinki:m.rozpisz(odcinki).opis}:{}),...(j.wstrzymany?{wstrzymany:true}:{})}
}
const tenSam=(k,w)=>k.rola==='zawodnik'&&k.konto===w.konto&&k.org===w.org
// Jeden zapis po sprawdzeniu wszystkich tygodni. Odczyty wykonuje panel wraz ze swoją kontrolą rewizji.
export async function synchronizuj(k,api,nowa=null,{teraz=Date.now(),odcinki=()=>import('/odcinki.mjs'),wazne=()=>true,potwierdzono=()=>{}}={}){
  if(!await sprawdzPrywatnosc())return false
  const odmowa=trwale()&&localStorage.getItem(ODMOWA)
  const stara=aktualna(teraz),w=nowa??stara
  if(alfa()!=='tak'||!w||!tenSam(k,w)||nowa&&stara||!wazne())return false
  const m=await odcinki(),od=dzien(teraz),dni=Object.fromEntries(Array.from({length:DNI},(_,i)=>[dodaj(od,i),[]]))
  let wersja
  for(let t=dodaj(od,-((new Date(od).getUTCDay()+6)%7));t<=dodaj(od,DNI-1);t=dodaj(t,7)){
    const tydzien=await api('tydzienPlanu',{od:t})
    if(!wazne()||wspolne())return false
    if(tydzien.od!==t||tydzien.do!==dodaj(t,6)||!tydzien.wersje||!Array.isArray(tydzien.jednostki))throw Error('Niepełny tydzień')
    const v=JSON.stringify(tydzien.wersje)
    if(wersja&&v!==wersja)throw Error('Zmiana planu')
    wersja=v
    for(const j of tydzien.jednostki){
      if(j.data<t||j.data>tydzien.do)throw Error('Inny tydzień')
      if(Object.hasOwn(dni,j.data))dni[j.data].push(jednostka(j,m))
    }
  }
  const wynik=await zamknij(w,{dni,zapisano:teraz})
  const kto=await api('kontekst')
  if(!tenSam(kto,w)||kto.rewizja!==k.rewizja)return false
  return navigator.locks.request(KLUCZ,async()=>{
    const ostatnia=aktualna(teraz)
    if(!wazne()||ostatnia?.id!==stara?.id||ostatnia?.kopia!==stara?.kopia||wspolne())return false
    if(trwale()){
      const t=JSON.stringify(wynik)
      if(t.length>LIMIT)return false
      try{
        await transakcjaKopii(stan=>{
          const poprzedni=JSON.parse(stan.plan??'null')
          if(stan.wspolne||!wazne()||localStorage.getItem(ODMOWA)!==odmowa||
            poprzedni?.id!==stara?.id||poprzedni?.kopia!==stara?.kopia)throw Error('Zmiana zgody lub planu')
          stan.plan=t
          localStorage.setItem(KLUCZ,t)
        })
        if(!wazne()||wspolne()||localStorage.getItem(ODMOWA)!==odmowa||localStorage.getItem(KLUCZ)!==t)return false
        if(nowa)localStorage.removeItem(ODMOWA)
      }catch{
        await sprawdzPrywatnosc()
        return false
      }
    }else if(!zapis(wynik))return false
    // Numer wersji pozostaje wyłącznie w bieżącym widoku. Samo pobranie nie jest potwierdzeniem.
    potwierdzono(wersja)
    return true
  })
}

const kiedy=t=>new Date(t).toLocaleString('pl-PL',{timeZone:'Europe/Warsaw',dateStyle:'long',timeStyle:'short'})
const data=d=>new Date(d+'T12:00Z').toLocaleDateString('pl-PL',{timeZone:'Europe/Warsaw',weekday:'long',day:'numeric',month:'long'})
function element(r,typ,t='',klasa=''){
  const e=document.createElement(typ)
  e.className=klasa
  e.textContent=t
  return r.appendChild(e)
}
function przycisk(r,t,f){
  const b=element(r,'button',t)
  b.type='button'
  b.onclick=f
  return b
}
export function poleHasla(r,opis){
  const l=element(r,'label',opis+' '),p=element(l,'input')
  p.type='password'
  p.autocomplete='off'
  p.size=15
  p.maxLength=160
  return p
}
export function widokKopii(r,poUsunieciu=()=>{}){
  let pokazano=null,nr=0
  // Po zasłonięciu karty wróć do tych samych dni dopiero po odblokowaniu tej samej kopii.
  // Nie utrwalamy wyboru na urządzeniu.
  let wybor=null
  function zablokuj(){
    if(pokazano)wybor={id:pokazano.id,dni:new Set([...r.querySelectorAll('details[open][data-dzien]')].map(e=>e.dataset.dzien))}
    nr++
    pokazano=null
    r.replaceChildren()
    const w=aktualna()
    if(wybor?.id!==w?.id)wybor=null
    element(r,'h2','Plan bez internetu')
    if(!w){
      element(r,'p',wspolne()?'Na wspólnym urządzeniu nie zapisujemy planu.':'Brak dostępnej kopii. Połącz się z One i włącz plan na swoim urządzeniu.')
      return
    }
    element(r,'p','Ostatnia synchronizacja · '+kiedy(w.zapisano)+'. Plan mógł się zmienić.')
    const p=poleHasla(r,'Hasło do planu')
    const b=przycisk(r,'Otwórz plan',async()=>{
      const start=nr
      b.disabled=true
      try{
        const wynik=otworz(p.value)
        p.value=''
        const plan=await wynik
        if(start!==nr||document.hidden)return
        if(!plan||w.kopia!==aktualna()?.kopia)return zablokuj()
        pokazano={id:w.id,dzien:dzien(Date.now()),kopia:w.kopia}
        r.replaceChildren()
        element(r,'h2','Twój plan · kopia')
        element(r,'p','Ostatnia synchronizacja · '+kiedy(plan.zapisano)+'. Plan mógł się zmienić. Czas polski.')
        const dni=Object.entries(plan.dni).filter(([d])=>d>=pokazano.dzien)
        if(!dni.length)element(r,'p','Kopia nie obejmuje dzisiejszego dnia. Połącz się z One.')
        for(const [d,lista] of dni){
          const dzis=d===pokazano.dzien
          const sekcja=element(r,dzis?'article':'details','','dzien')
          sekcja.dataset.dzien=d
          if(!dzis&&wybor?.dni.has(d))sekcja.open=true
          element(sekcja,dzis?'h3':'summary',(dzis?'Dziś · ':'')+data(d))
          if(!lista.length)element(sekcja,'p','Bez planu.')
          for(const j of lista){
            element(sekcja,'p',j.co)
            for(const opis of j.odcinki?.split(' / ')??[])element(sekcja,'p',opis)
          }
        }
        przycisk(r,'Zablokuj plan',zablokuj)
        usuwanie()
      }catch{blad.textContent='Nie udało się otworzyć kopii. Sprawdź hasło.'}
      finally{b.disabled=false}
    })
    p.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();b.click()}}
    const blad=element(r,'p')
    blad.setAttribute('role','status')
    usuwanie()
  }
  function usuwanie(){
    przycisk(r,'Usuń kopię',async()=>{
      if(await zapytaj('Wyłączyć plan bez internetu i usunąć kopię?')){zablokuj();const ok=await usunPlan();zablokuj();if(ok)poUsunieciu();else element(r,'p','Nie potwierdzono usunięcia kopii. Ponów próbę.')}
    })
  }
  zablokuj()
  return {zablokuj,sprawdz(){
    if(pokazano&&(pokazano.dzien!==dzien(Date.now())||pokazano.kopia!==aktualna()?.kopia))zablokuj()
  }}
}
if(globalThis.document?.documentElement?.hasAttribute?.('data-alpha-offline')&&alfa()==='tak'){
  const opis=document.getElementById('opis')
  opis.textContent='Po ponownym uruchomieniu bez połączenia możesz tylko odczytać zapisaną kopię planu. Wynik wpisz po połączeniu z One. Strona otworzy się wtedy automatycznie.'
  const r=element(document.querySelector('main'),'section')
  void sprawdzPrywatnosc().then(dostep=>{
  if(!dostep&&!wspolne()){element(r,'p','Nie można potwierdzić ustawień prywatności. Połącz się z One.');return}
  const widok=widokKopii(r)
  addEventListener('storage',e=>{if(!e.key||[WSPOLNE,KLUCZ].includes(e.key))widok.zablokuj()})
  addEventListener('pagehide',widok.zablokuj)
  document.addEventListener('visibilitychange',widok.zablokuj)
  setInterval(widok.sprawdz,1000)
  })
}

// Panel udostępnia tylko wywołania w bieżącym kontekście, bez kopiowania sesji do magazynu.
let odbiorca
export function przyPolaczeniu(f){odbiorca=f}
async function polacz(k,api){
  if(alfa()!=='tak'){usunPlan();return false}
  const kto=await api('kontekst')
  if(!k.konto||!k.org||!tenSam(kto,k)||kto.rewizja!==k.rewizja)return false
  if(!await sprawdzPrywatnosc(k)&&!wspolne()){wyczysc();return false}
  return odbiorca?.(k,api)??false
}
