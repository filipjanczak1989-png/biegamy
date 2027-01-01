import {zapytaj} from '../../pytanie.mjs'
// JAN-003 • wpisany bieg nie ginie, gdy znika sieć, karta albo bateria. Ochrona działa sama, bez włączania i bez kluczy do przepisywania.
// Kopia jest zaszyfrowana kluczem, który zna tylko serwer i który dostaje wyłącznie właściciel konta po zalogowaniu. Na wspólnym telefonie
// następna osoba nie odczyta więc niczego, a kto chce, wyłącza kopie na tym urządzeniu jednym przyciskiem. Nie serializujemy DOM ani sesji.
// Klucz przychodzi zaraz po wejściu, gdy sieć jeszcze jest, i zostaje tylko w pamięci otwartej karty: formularz otwarty już bez sieci też ma ochronę.
const enc=new TextEncoder()
const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('')
const bytes=s=>Uint8Array.from(s.match(/../g),p=>parseInt(p,16))
const grupa='one-szkic-1-'
const limit=48*3600000
const naDysku=store=>!!globalThis.window&&store===globalThis.localStorage
const trwale=async fn=>(await import('/bez-internetu.mjs')).transakcjaKopii(fn)
const zgodnyStan=async store=>{
  if(naDysku(store))await trwale()
}
function utrwal(store,id,bylo,zapis){
  if(store.getItem(id)!==bylo)throw Error('Konflikt')
  if(!naDysku(store)){
    if(zapis===null)store.removeItem(id)
    else store.setItem(id,zapis)
    return
  }
  return trwale(stan=>{
    if(stan.wspolne)throw Error('Wspólne')
    if((stan.kopie[id]??null)!==bylo)throw Error('Konflikt')
    if(zapis===null)delete stan.kopie[id]
    else stan.kopie[id]=zapis
  })
}
const WSPOLNE='one-wspolne-urzadzenie'
export const wspolne=store=>{try{return (store??localStorage).getItem(WSPOLNE)==='1'}catch{return false}}
export function kontekst(k){
  if(k?.rola!=='zawodnik'||!k.konto||!k.org)throw Error('Brak dostępu')
  return JSON.stringify([grupa,k.org,k.konto,k.rola])
}
export const nowyKod=()=>hex(crypto.getRandomValues(new Uint8Array(16))).match(/.{8}/g).join('-')
// Każda osoba ma jedno stałe miejsce na kopię i tyle dodatkowych, ile formularzy wypełnia naraz w różnych kartach.
const czystyKod=kod=>{
  const s=kod.toLowerCase().replace(/[- ]/g,'')
  if(!/^[a-f0-9]{32}$/.test(s))throw Error('Kod')
  return s
}
const stale=async(kod,owner)=>grupa+hex(await crypto.subtle.digest('SHA-256',enc.encode(owner+czystyKod(kod))))
const doKiedyKopia=(store,id)=>{try{return JSON.parse(store.getItem(id)).doKiedy||0}catch{return 0}}
// Zajęte miejsca tej osoby, od najświeższego.
export async function miejsca(kod,owner,store){
  const id=await stale(kod,owner)
  return Object.keys(store).filter(k=>k===id||k.startsWith(id+'-')).sort((a,b)=>doKiedyKopia(store,b)-doKiedyKopia(store,a))
}
// RC3-03 • wyłącznie surowe pola edytora. Nie odczytujemy DOM ani opisów.
const rodzaje=['powtorzenie','przerwa','miedzyczas']
function cyfry(x,n){
  if(typeof x!=='string'||x.length>n||!/^[0-9]*$/.test(x))throw Error('Liczba')
  return x
}
function zegar(x){
  if(typeof x!=='string'||!/^([0-9]{0,4}:){0,2}[0-9]{0,4}$/.test(x)||x.length>10)throw Error('Czas odcinka')
  return x
}
// Wersja 2 dokłada czas w ruchu. Bez niego zapis zostaje w wersji 1, którą zna także poprzednie wydanie.
export function zapakujOdcinki({tempo='',ruch='',wiersze}){
  if(!Array.isArray(wiersze)||wiersze.length>100)throw Error('Lista odcinków')
  return JSON.stringify([ruch?2:1,zegar(tempo),wiersze.map(({rodzajOdcinka,ile,metry,czas})=>{
    const i=rodzaje.indexOf(rodzajOdcinka)
    if(i<0||i===2&&ile!=='1')throw Error('Rodzaj odcinka')
    return [i,cyfry(ile,3),cyfry(metry,8),zegar(czas)]
  }),...(ruch?[zegar(ruch)]:[])])
}
export function rozpakujOdcinki(s){
  const [v,tempo,lista,ruch='']=JSON.parse(s)
  if(![1,2].includes(v)||!Array.isArray(lista)||lista.length>100)throw Error('Wersja odcinków')
  const dane={tempo,...(ruch?{ruch}:{}),wiersze:lista.map(([i,ile,metry,czas])=>({rodzajOdcinka:rodzaje[i],ile,metry,czas}))}
  if(zapakujOdcinki(dane)!==s)throw Error('Format odcinków')
  return dane
}
export async function sejf(kod,owner,store,czas=Date.now,miejsce=null){
  const s=czystyKod(kod)
  const additionalData=enc.encode(owner)
  const key=await crypto.subtle.importKey('raw',bytes(s),'AES-GCM',false,['encrypt','decrypt'])
  const id=miejsce??await stale(kod,owner)
  let poprzedni=store.getItem(id)
  return {
    id,istnieje:()=>!!poprzedni,
    async zapisz(pola){
      if(pola.length===11)rozpakujOdcinki(pola[10])
      const iv=crypto.getRandomValues(new Uint8Array(12))
      const doKiedy=czas()+limit
      const tekst=enc.encode(JSON.stringify({pola,doKiedy}))
      const dane=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData},key,tekst)
      // Inna karta mogła w trakcie szyfrowania oznaczyć urządzenie jako wspólne. Sprawdzenie stoi tuż przy zapisie, bez czekania pomiędzy.
      if(wspolne(store))throw Error('Wspólne')
      if(store.getItem(id)!==poprzedni)throw Error('Konflikt')
      const zapis=JSON.stringify({iv:hex(iv),dane:hex(dane),doKiedy})
      if(zapis.length>24000)throw Error('Rozmiar kopii')
      await utrwal(store,id,poprzedni,zapis)
      poprzedni=zapis
    },
    async czytaj(){
      if(!poprzedni||poprzedni.length>24000)throw Error('Brak')
      const r=JSON.parse(poprzedni)
      const tekst=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(r.iv),additionalData},key,bytes(r.dane))
      const {pola,doKiedy}=JSON.parse(new TextDecoder().decode(tekst))
      if(doKiedy<=czas()||doKiedy!==r.doKiedy||!Array.isArray(pola)||pola.length<6||pola.length>11||pola.some(x=>typeof x!=='string'))throw Error('Nieaktualne')
      if(pola.length===11)rozpakujOdcinki(pola[10])
      return pola
    },
    usun(){
      if(poprzedni!==store.getItem(id))throw Error('Konflikt')
      const trwa=utrwal(store,id,poprzedni,null)
      if(trwa)return trwa.then(()=>{poprzedni=null})
      poprzedni=null
    }
  }
}
export function sprzataj(store,teraz=Date.now()){
  for(const key of Object.keys(store))if(key.startsWith(grupa)){
    try{if(JSON.parse(store.getItem(key)).doKiedy<=teraz)store.removeItem(key)}catch{}
  }
}
const BEZ_KOPII='Urządzenie jest oznaczone jako wspólne. Kopii nie ma, a wpis istnieje tylko w otwartej karcie.'
const jakas=store=>Object.keys(store).some(k=>k.startsWith(grupa))
const opisPol=([data,,dystans,min])=>[Number(dystans)?Number(dystans).toLocaleString('pl-PL',{maximumFractionDigits:3})+' km':'',Number(min)?min+' min':'',data?new Date(data+'T12:00Z').toLocaleDateString('pl-PL',{day:'numeric',month:'long',timeZone:'UTC'}):''].filter(Boolean).join(' · ')
// Klucz właściciela tej sesji. Inna sesja, wylogowanie i odmowa serwera kasują go.
let zapamietany=null
const bezSieci=e=>['TypeError','TimeoutError','AbortError'].includes(e?.name)||/^50[234]$/.test(e?.message)
async function pobierz(api){
  const kto=api.kto?.()??null,k=await api('kontekst'),owner=kontekst(k),dane=await api('kluczSzkicu')
  if(dane.owner!==owner||(api.kto?.()??null)!==kto)throw Error('Inne konto')
  return {kto,owner,kod:dane.kod,ocena:k.zdrowie?.odczucia===true||(!k.zdrowie&&!!globalThis.document?.documentElement?.dataset?.director)}
}
const moj=api=>zapamietany&&zapamietany.kto!==null&&zapamietany.kto===(api.kto?.()??null)?zapamietany:null
export function zapomnijOchrone(){zapamietany=null}
export async function przygotujOchrone(api){
  try{if(globalThis.window)await zgodnyStan(localStorage)}catch{return false}
  if(wspolne()||!globalThis.navigator?.locks||!globalThis.crypto?.subtle)return false
  if(moj(api))return true
  try{zapamietany=await pobierz(api)}catch(e){if(!bezSieci(e))zapamietany=null}
  return !!moj(api)
}
export const maOchrone=api=>!wspolne()&&!!moj(api)
async function mojaKopia(api,store=localStorage){
  let k
  try{k=zapamietany=await pobierz(api)}
  catch(e){
    if(!bezSieci(e)){zapamietany=null;throw e}
    k=moj(api)
    if(!k)throw e
  }
  await zgodnyStan(store)
  if(wspolne(store))throw Error('Wspólne')
  if(!k.ocena&&naDysku(store))await usunOdczucia(k,store)
  return {ocena:k.ocena,owner:k.owner,otworz:id=>sejf(k.kod,k.owner,store,Date.now,id),miejsca:()=>miejsca(k.kod,k.owner,store),stale:await stale(k.kod,k.owner)}
}
// Po odmowie usuwamy wyłącznie odczucia właściciela, także z porzuconych kart.
async function usunOdczucia(k,store){
  // Aktywny formularz zapisuje swoją zmianę sam, ze swoim numerem wersji.
  const kopie={miejsca:()=>miejsca(k.kod,k.owner,store)}
  for(const id of await porzucone(kopie)){
    const cel=await sejf(k.kod,k.owner,store,Date.now,id)
    let dane
    try{dane=await cel.czytaj()}catch{continue}
    if(dane[7]||dane[8]){
      dane[7]=dane[8]=''
      await cel.zapisz(dane)
    }
  }
}
if(globalThis.window&&globalThis.BroadcastChannel){
  const kanal=new BroadcastChannel('one-odczucia')
  kanal.onmessage=async e=>{
    const k=zapamietany
    if(!k||e.data!==JSON.parse(k.owner)[2])return
    k.ocena=false
    for(const ref of zywe)formularze.get(ref.deref())?.(false,true)
    try{await usunOdczucia(k,localStorage)}catch{} // ponowienie przy logowaniu
  }
}
// Kto trzyma miejsce: otwarty formularz ma na nie zamek przeglądarki, więc inna karta ani nie nadpisze jego kopii, ani nie zaproponuje jej jako
// porzuconej. Zamek znika razem z kartą. Formularz zamknięty w tej samej karcie oddaje miejsce następnemu od razu, a innym kartom po chwili.
const ZYWY='one-szkic-zywy-',trzymane=new Map()
const oddaj=id=>{const t=trzymane.get(id);trzymane.delete(id);t?.pusc()}
const wTejKarcie=id=>{const p=trzymane.get(id)?.pole.deref();return p?.isConnected?p:null}
function zajmij(id,pole,zamki=globalThis.navigator?.locks){
  const obcy=wTejKarcie(id)
  if(obcy)return Promise.resolve(obcy===pole)
  if(trzymane.has(id)){trzymane.get(id).pole=new WeakRef(pole);return Promise.resolve(true)}
  if(!zamki)return Promise.resolve(true)
  return new Promise(ok=>{
    zamki.request(ZYWY+id,{ifAvailable:true},zamek=>{
      if(!zamek)return ok(false)
      return new Promise(pusc=>{trzymane.set(id,{pole:new WeakRef(pole),pusc});ok(true);pilnuj()})
    }).catch(()=>ok(false))
  })
}
let straz=null
function pilnuj(){
  straz??=setInterval(()=>{
    for(const [id,t] of trzymane){
      if(t.pole.deref()?.isConnected)t.bez=0
      else if((t.bez=(t.bez??0)+1)>1)oddaj(id)
    }
    if(!trzymane.size){clearInterval(straz);straz=null}
  },1500)
}
// Miejsca, przy których nikt teraz nie pisze.
async function porzucone(kopie){
  const zywe=new Set(((await globalThis.navigator?.locks?.query?.())?.held??[]).map(z=>z.name).filter(n=>n.startsWith(ZYWY)).map(n=>n.slice(ZYWY.length)))
  return (await kopie.miejsca()).filter(id=>trzymane.has(id)?!wTejKarcie(id):!zywe.has(id))
}
// Oznaczenie urządzenia jako wspólnego i zapis kopii nie mogą się minąć: zapisy trzymają zamek wspólnie, przełącznik na wyłączność.
const ZAMEK='one-szkice'
// Trasy zapamiętane na tym urządzeniu znikają razem ze szkicami. Brak modułu nie wstrzymuje oznaczenia.
const usunSlady=()=>globalThis.indexedDB?import('/slad-lokalny.mjs').then(m=>m.usunWszystkie()).catch(()=>{}):null
const usunKopie=store=>{for(const k of Object.keys(store))if(k.startsWith(grupa))store.removeItem(k)}
export const oznaczWspolne=(wlacz,store=localStorage,zamki=globalThis.navigator?.locks)=>{
  const zrob=()=>{
    if(naDysku(store))return trwale(stan=>{stan.wspolne=wlacz}).then(()=>{
      if(!wlacz)return
      zapamietany=null
      return usunSlady()
    })
    if(!wlacz)return store.removeItem(WSPOLNE)
    store.setItem(WSPOLNE,'1')
    usunKopie(store)
    zapamietany=null
    return usunSlady()
  }
  return zamki?zamki.request(ZAMEK,zrob):zrob()
}
// Wiadomość z innej karty. Kopia, która mimo wszystko zdążyła powstać w drugim procesie przeglądarki, znika tutaj.
const formularze=new WeakMap(),zywe=new Set()
globalThis.addEventListener?.('storage',e=>{
  if(e.key!==WSPOLNE)return
  const wlaczone=e.newValue==='1'
  if(wlaczone){
    zapamietany=null
    try{usunKopie(localStorage)}catch{}
    void usunSlady()
  }
  for(const w of zywe){
    const pole=w.deref()
    if(pole)formularze.get(pole)?.(wlaczone)
    else zywe.delete(w)
  }
})
globalThis.addEventListener?.('one-wyjscie',zapomnijOchrone)
globalThis.addEventListener?.('one-wygasla',zapomnijOchrone)
// Ekran Dzisiaj pyta, czy ta osoba ma niedokończony bieg. Bez żadnej kopii na urządzeniu nie pyta nawet serwera.
export async function niedokonczony(api,store=localStorage){
  try{
    await zgodnyStan(store)
    sprzataj(store)
    if(wspolne(store)||!jakas(store))return null
    const kopie=await mojaKopia(api,store)
    for(const id of await porzucone(kopie))try{return opisPol(await (await kopie.otworz(id)).czytaj())}catch{}
    return null
  }catch{return null}
}
// Zwraca funkcję, która po potwierdzonym zapisie usuwa kopię.
export function szkic(pole,pola,api,seria=null){
  const sesja=api.kto?.()
  const aktualna=()=>api.kto?.()===sesja
  function zgoda(tak){
    if(!pola[7])return
    for(const f of [pola[7],pola[8]]){
      f.disabled=!tak
      if(!tak)f.value=''
    }
    pola[7].closest('details').hidden=!tak
  }
  const box=document.createElement('section')
  box.className='alpha-szkic'
  const odzysk=document.createElement('div')
  odzysk.className='alpha-odzysk'
  odzysk.hidden=true
  odzysk.innerHTML='<strong></strong><button type="button" class="glowny">Przywróć ten bieg</button><button type="button">Usuń</button>'
  box.innerHTML='<details><summary>Ochrona wpisu</summary><p></p><button type="button"></button></details>'
  pole.querySelector('.wiersz').before(odzysk)
  pole.append(box)
  const [przywroc,usun]=odzysk.querySelectorAll('button'),opcja=box.querySelector('details button'),opis=box.querySelector('details p')
  const komunikat=document.createElement('small')
  komunikat.className='stan-kopii'
  komunikat.setAttribute('role','status')
  pole.querySelector('.wiersz').after(komunikat)
  for(const f of pola)f.autocomplete='off'
  try{sprzataj(localStorage)}catch{}
  let skrytka=null,czeka=null,kolejka=Promise.resolve(),numer=0,zmiana=false,ladowanie=null,nieudane=-Infinity
  const serial=(cel,fn)=>navigator.locks?navigator.locks.request(ZAMEK,{mode:'shared'},()=>navigator.locks.request(cel.id,fn)):fn()
  const wartosc=f=>f.type==='checkbox'?f.checked?'tak':'nie':f.value,odczyt=()=>{
    const dane=pola.map(wartosc)
    if(seria){
      const stan=seria.odczytaj()
      if(stan.tempo||stan.ruch||stan.wiersze.length){
        if(dane.length!==10)throw Error('Niepełny formularz')
        dane.push(zapakujOdcinki(stan))
      }
    }
    return dane.slice(7).some(Boolean)?dane:dane.slice(0,7)
  }
  const info=(t,kopia=false)=>{komunikat.textContent=t;pole.dataset.kopia=kopia?'tak':'nie'}
  const utrata=e=>e?.message==='Wspólne'?bezKopii():info(e?.message==='Konflikt'?'Ten wpis zmienia też inna karta. Dokończ go w jednej z nich.':'Nie udało się zachować kopii na telefonie. Nie zamykaj tego formularza przed zapisem.')
  function pokazOpcje(){
    const w=wspolne()
    opis.textContent=w?'To urządzenie jest oznaczone jako wspólne. Niezapisany bieg istnieje tylko w otwartej karcie, a po utracie sieci znika po 5 minutach.':'Niezapisany bieg czeka zaszyfrowany na tym urządzeniu do 48 godzin. Otworzy go tylko Twoje konto. Po zapisie w One kopia znika.'
    opcja.textContent=w?'To moje urządzenie, chroń wpisy':'To wspólne urządzenie, nie zostawiaj kopii'
  }
  pokazOpcje()
  function bezKopii(){
    numer++
    if(skrytka)oddaj(skrytka.id)
    skrytka=czeka=ladowanie=null
    odzysk.hidden=true
    pokazOpcje()
    info(BEZ_KOPII)
  }
  // Także formularz schowany po utracie sieci: nie ma go wtedy na stronie, a nadal twierdziłby, że kopia istnieje.
  formularze.set(pole,(wlaczone,cofnieto)=>{
    if(cofnieto){
      zgoda(false)
      if(czeka?.pola.length>=9)czeka.pola[7]=czeka.pola[8]=''
      if(pola[7]&&zmiana)pola[7].dispatchEvent(new Event('input',{bubbles:true}))
      return
    }
    if(wlaczone)return bezKopii()
    ladowanie=null
    pokazOpcje()
    info('')
    if(pole.isConnected)przygotuj()
  })
  zywe.add(new WeakRef(pole))
  function zapisz(){
    if(!skrytka)return
    const cel=skrytka,n=++numer
    info('Zachowuję zmiany…')
    kolejka=kolejka.then(async()=>{
      if(n!==numer||skrytka!==cel)return
      // Formularz wrócił na stronę po przerwie, a jego miejsce zajęła w tym czasie inna karta: dostaje nowe, a tamta kopia zostaje.
      if(!await zajmij(cel.id,pole)){
        skrytka=await noweMiejsce(await mojaKopia(api),false)
        return zapisz()
      }
      await serial(cel,async()=>{
        if(n!==numer||!aktualna()||skrytka!==cel)return
        await cel.zapisz(odczyt())
      })
      if(n===numer)info('Zachowane na tym urządzeniu. W dzienniku będzie po zapisaniu.',true)
    }).catch(utrata)
  }
  // Stałe miejsce zna też poprzednie wydanie, więc pierwszy formularz bierze właśnie je. Po powrocie do starszej wersji kopia nadal tam czeka.
  async function noweMiejsce(kopie,moznaStale){
    if(moznaStale){
      const cel=await kopie.otworz(kopie.stale)
      if(!cel.istnieje()&&await zajmij(cel.id,pole))return cel
    }
    const cel=await kopie.otworz(kopie.stale+'-'+hex(crypto.getRandomValues(new Uint8Array(4))))
    await zajmij(cel.id,pole)
    return cel
  }
  async function zaproponuj(kopie){
    czeka=null
    const wolne=(await porzucone(kopie)).filter(id=>id!==skrytka?.id)
    let ile=wolne.length
    for(const id of wolne){
      const cel=await kopie.otworz(id)
      let dane
      try{dane=await cel.czytaj()}catch{ile--;await serial(cel,()=>cel.usun()).catch(()=>{});continue}
      czeka={cel,pola:dane}
      break
    }
    odzysk.hidden=!czeka
    if(czeka)odzysk.querySelector('strong').textContent=(ile>1?'Masz niedokończone biegi ('+ile+'). Najnowszy: ':'Masz niedokończony bieg: ')+(opisPol(czeka.pola)||'bez dystansu i czasu')+'.'
  }
  // Po nieudanej próbie następna dopiero po pięciu sekundach: bez sieci każda litera pytałaby serwer.
  const przygotuj=()=>ladowanie??=performance.now()-nieudane<5000?null:(async()=>{
    if(wspolne())return info(BEZ_KOPII)
    if(!navigator.locks||!globalThis.crypto?.subtle)throw Error('Bez szyfrowania')
    const kopie=await mojaKopia(api)
    if(!pole.isConnected||wspolne()||!aktualna())return
    zgoda(kopie.ocena)
    await zaproponuj(kopie)
    if(!aktualna()||wspolne())return
    // Nowy wpis ma własne miejsce, więc nie czeka na decyzję o poprzednim i go nie zastąpi.
    skrytka??=await noweMiejsce(kopie,!czeka)
    if(zmiana)zapisz()
    if(czeka&&pole.dataset.przywroc&&!zmiana)await wczytaj()
  })().catch(()=>{ladowanie=null;nieudane=performance.now();info(navigator.onLine===false?'Brak sieci, więc nie mogę zachować kopii. Nie zamykaj formularza przed zapisem.':'Kopia na tym urządzeniu jest niedostępna. Nie zamykaj formularza przed zapisem.')})
  async function wczytaj(){
    const c=czeka
    if(!c)return
    if(c.pola.length===11&&!seria)return info('Ten szkic zawiera odcinki. Otwórz go w wersji obsługującej ich odzyskanie.')
    // Dostęp sprawdzamy jeszcze raz: między otwarciem formularza a kliknięciem mogło zmienić się konto.
    const kopie=await mojaKopia(api)
    if(!(await kopie.miejsca()).includes(c.cel.id)||!pole.isConnected)throw Error('Inne konto')
    if(!await zajmij(c.cel.id,pole))throw Error('Inna karta')
    if(!aktualna()||wspolne()||c!==czeka||!pole.isConnected)throw Error('Inne konto')
    zgoda(kopie.ocena)
    if(!kopie.ocena&&c.pola.length>=9&&(c.pola[7]||c.pola[8])){
      c.pola[7]=c.pola[8]=''
      await serial(c.cel,()=>c.cel.zapisz(c.pola))
    }
    if(!aktualna()||wspolne())throw Error('Inne konto')
    const odcinki=c.pola.length===11?rozpakujOdcinki(c.pola[10]):{tempo:'',wiersze:[]}
    seria?.przywroc(odcinki)
    c.pola.slice(0,pola.length).forEach((v,i)=>{if(pola[i].type==='checkbox')pola[i].checked=v==='tak';else pola[i].value=v})
    const moje=skrytka
    numer++
    if(moje&&moje.id!==c.cel.id){
      await kolejka
      if(moje.istnieje())await serial(moje,()=>moje.usun()).catch(()=>{})
      oddaj(moje.id)
    }
    skrytka=c.cel
    pola[2].dispatchEvent(new Event('input',{bubbles:true}))
    czeka=null
    odzysk.hidden=true
    await kolejka
    info('Bieg przywrócony. Sprawdź pola i zapisz.',true)
  }
  przywroc.onclick=async()=>{
    if(zmiana&&!await zapytaj('Zastąpić to, co jest teraz w polach, zachowanym biegiem?'))return
    przywroc.disabled=true
    try{await wczytaj()}catch(e){info(e.message==='Inna karta'?'Ten bieg jest właśnie otwarty w innej karcie. Dokończ go tam.':'Nie udało się przywrócić biegu. Sprawdź połączenie i spróbuj ponownie. Kopia zostaje.')}
    finally{przywroc.disabled=false}
  }
  usun.onclick=async()=>{
    if(!czeka||!await zapytaj('Usunąć niedokończony bieg z tego urządzenia?'))return
    try{
      const {cel}=czeka
      await serial(cel,()=>cel.usun())
      await zaproponuj(await mojaKopia(api))
      info('Usunięto niedokończony bieg.')
      if(zmiana)zapisz()
    }catch(e){utrata(e)}
  }
  opcja.onclick=async()=>{
    const wlacz=!wspolne()
    if(wlacz&&!await zapytaj('Oznaczyć urządzenie jako wspólne? Usunę zachowane tu biegi i nie będę zostawiać nowych.'))return
    try{
      numer++
      await kolejka
      if(wlacz){
        await oznaczWspolne(true)
        if(skrytka)oddaj(skrytka.id)
        skrytka=czeka=null
        odzysk.hidden=true
      }else await oznaczWspolne(false)
    }catch{return info('Pamięć przeglądarki jest niedostępna. Wpis istnieje tylko w otwartej karcie.')}
    pokazOpcje()
    ladowanie=null
    info(wlacz?BEZ_KOPII:'')
    if(!wlacz)przygotuj()
  }
  // Edytor wysyła zdarzenie po edycji, dodaniu, usunięciu lub przestawieniu wiersza.
  if(seria)pole.addEventListener('one-zmiana-odcinkow',zmieniono)
  pole.addEventListener('input',e=>{if(pola.includes(e.target))zmieniono()})
  function zmieniono(){
    if(!aktualna())return
    zmiana=true
    if(skrytka)zapisz()
    else przygotuj()
  }
  if(pole.closest('dialog')||pole.open)przygotuj()
  else pole.addEventListener('toggle',()=>{if(pole.open)przygotuj()})
  return async()=>{
    const cel=skrytka
    if(!cel)return
    skrytka=ladowanie=null
    zmiana=false
    numer++
    kolejka=kolejka.then(()=>serial(cel,()=>cel.istnieje()&&cel.usun())).then(()=>{oddaj(cel.id);info('')}).catch(utrata)
    return kolejka
  }
}
