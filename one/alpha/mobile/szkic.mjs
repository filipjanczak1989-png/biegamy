// JAN-003 • wpisany bieg nie ginie, gdy znika sieć, karta albo bateria. Ochrona działa sama, bez włączania i bez kluczy do przepisywania.
// Kopia jest zaszyfrowana kluczem, który zna tylko serwer i który dostaje wyłącznie właściciel konta po zalogowaniu. Na wspólnym telefonie
// następna osoba nie odczyta więc niczego, a kto chce, wyłącza kopie na tym urządzeniu jednym przyciskiem. Nie serializujemy DOM ani sesji.
// Klucz przychodzi zaraz po wejściu, gdy sieć jeszcze jest, i zostaje tylko w pamięci otwartej karty: formularz otwarty już bez sieci też ma ochronę.
const enc=new TextEncoder()
const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('')
const bytes=s=>Uint8Array.from(s.match(/../g),p=>parseInt(p,16))
const grupa='one-szkic-1-'
const limit=48*3600000
const WSPOLNE='one-wspolne-urzadzenie'
export const wspolne=store=>{try{return (store??localStorage).getItem(WSPOLNE)==='1'}catch{return false}}
export function kontekst(k){
  if(k?.rola!=='zawodnik'||!k.konto||!k.org)throw Error('Brak dostępu')
  return JSON.stringify([grupa,k.org,k.konto,k.rola])
}
export const nowyKod=()=>hex(crypto.getRandomValues(new Uint8Array(16))).match(/.{8}/g).join('-')
export async function sejf(kod,owner,store,czas=Date.now){
  const s=kod.toLowerCase().replace(/[- ]/g,'')
  if(!/^[a-f0-9]{32}$/.test(s))throw Error('Kod')
  const additionalData=enc.encode(owner)
  const key=await crypto.subtle.importKey('raw',bytes(s),'AES-GCM',false,['encrypt','decrypt'])
  const id=grupa+hex(await crypto.subtle.digest('SHA-256',enc.encode(owner+s)))
  let poprzedni=store.getItem(id)
  return {
    id,istnieje:()=>!!poprzedni,
    async zapisz(pola){
      const iv=crypto.getRandomValues(new Uint8Array(12))
      const doKiedy=czas()+limit
      const tekst=enc.encode(JSON.stringify({pola,doKiedy}))
      const dane=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData},key,tekst)
      // Inna karta mogła w trakcie szyfrowania oznaczyć urządzenie jako wspólne. Sprawdzenie stoi tuż przy zapisie, bez czekania pomiędzy.
      if(wspolne(store))throw Error('Wspólne')
      if(store.getItem(id)!==poprzedni)throw Error('Konflikt')
      const zapis=JSON.stringify({iv:hex(iv),dane:hex(dane),doKiedy})
      store.setItem(id,zapis)
      poprzedni=zapis
    },
    async czytaj(){
      if(!poprzedni||poprzedni.length>24000)throw Error('Brak')
      const r=JSON.parse(poprzedni)
      const tekst=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(r.iv),additionalData},key,bytes(r.dane))
      const {pola,doKiedy}=JSON.parse(new TextDecoder().decode(tekst))
      if(doKiedy<=czas()||doKiedy!==r.doKiedy||!Array.isArray(pola)||pola.length<6||pola.length>7||pola.some(x=>typeof x!=='string'))throw Error('Nieaktualne')
      return pola
    },
    usun(){
      if(poprzedni!==store.getItem(id))throw Error('Konflikt')
      store.removeItem(id)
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
  const kto=api.kto?.()??null,owner=kontekst(await api('kontekst')),dane=await api('kluczSzkicu')
  if(dane.owner!==owner||(api.kto?.()??null)!==kto)throw Error('Inne konto')
  return {kto,owner,kod:dane.kod}
}
const moj=api=>zapamietany&&zapamietany.kto!==null&&zapamietany.kto===(api.kto?.()??null)?zapamietany:null
export function zapomnijOchrone(){zapamietany=null}
export async function przygotujOchrone(api){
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
  return {owner:k.owner,cel:await sejf(k.kod,k.owner,store)}
}
// Oznaczenie urządzenia jako wspólnego i zapis kopii nie mogą się minąć: zapisy trzymają zamek wspólnie, przełącznik na wyłączność.
const ZAMEK='one-szkice'
const usunKopie=store=>{for(const k of Object.keys(store))if(k.startsWith(grupa))store.removeItem(k)}
export const oznaczWspolne=(wlacz,store=localStorage,zamki=globalThis.navigator?.locks)=>{
  const zrob=()=>{
    if(!wlacz)return store.removeItem(WSPOLNE)
    store.setItem(WSPOLNE,'1')
    usunKopie(store)
    zapamietany=null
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
    sprzataj(store)
    if(wspolne(store)||!jakas(store))return null
    const {cel}=await mojaKopia(api,store)
    return cel.istnieje()?opisPol(await cel.czytaj()):null
  }catch{return null}
}
// Zwraca funkcję, która po potwierdzonym zapisie usuwa kopię.
export function szkic(pole,pola,api){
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
  const serial=(cel,fn)=>navigator.locks?navigator.locks.request(ZAMEK,{mode:'shared'},()=>navigator.locks.request(cel.id,fn)):fn(),odczyt=()=>pola.map(f=>f.value)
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
    skrytka=czeka=ladowanie=null
    odzysk.hidden=true
    pokazOpcje()
    info(BEZ_KOPII)
  }
  // Także formularz schowany po utracie sieci: nie ma go wtedy na stronie, a nadal twierdziłby, że kopia istnieje.
  formularze.set(pole,wlaczone=>{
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
    kolejka=kolejka.then(async()=>{
      if(n!==numer||skrytka!==cel)return
      await serial(cel,()=>cel.zapisz(odczyt()))
      if(n===numer)info('Zachowane na tym urządzeniu. W dzienniku będzie po zapisaniu.',true)
    }).catch(utrata)
  }
  // Po nieudanej próbie następna dopiero po pięciu sekundach: bez sieci każda litera pytałaby serwer.
  const przygotuj=()=>ladowanie??=performance.now()-nieudane<5000?null:(async()=>{
    if(wspolne())return info(BEZ_KOPII)
    if(!navigator.locks||!globalThis.crypto?.subtle)throw Error('Bez szyfrowania')
    const {cel}=await mojaKopia(api)
    if(!pole.isConnected||wspolne())return
    let pola2=null
    if(cel.istnieje())try{pola2=await cel.czytaj()}catch{await serial(cel,()=>cel.usun())}
    if(!pola2){skrytka=cel;if(zmiana)zapisz();return}
    czeka={cel,pola:pola2}
    odzysk.querySelector('strong').textContent='Masz niedokończony bieg: '+(opisPol(pola2)||'bez dystansu i czasu')+'.'
    odzysk.hidden=false
    if(pole.dataset.przywroc&&!zmiana)await wczytaj()
  })().catch(()=>{ladowanie=null;nieudane=performance.now();info(navigator.onLine===false?'Brak sieci, więc nie mogę zachować kopii. Nie zamykaj formularza przed zapisem.':'Kopia na tym urządzeniu jest niedostępna. Nie zamykaj formularza przed zapisem.')})
  async function wczytaj(){
    const c=czeka
    if(!c)return
    // Dostęp sprawdzamy jeszcze raz: między otwarciem formularza a kliknięciem mogło zmienić się konto.
    if((await mojaKopia(api)).cel.id!==c.cel.id||!pole.isConnected)throw Error('Inne konto')
    c.pola.slice(0,pola.length).forEach((v,i)=>{pola[i].value=v})
    pola[1].dispatchEvent(new Event('input',{bubbles:true}))
    skrytka=c.cel
    czeka=null
    odzysk.hidden=true
    info('Bieg przywrócony. Sprawdź pola i zapisz.',true)
  }
  przywroc.onclick=async()=>{
    if(zmiana&&!confirm('Zastąpić to, co jest teraz w polach, zachowanym biegiem?'))return
    przywroc.disabled=true
    try{await wczytaj()}catch{info('Nie udało się przywrócić biegu. Sprawdź połączenie i spróbuj ponownie. Kopia zostaje.')}
    finally{przywroc.disabled=false}
  }
  usun.onclick=async()=>{
    if(!czeka||!confirm('Usunąć niedokończony bieg z tego urządzenia?'))return
    try{
      const {cel}=czeka
      await serial(cel,()=>cel.usun())
      czeka=null;skrytka=cel;odzysk.hidden=true
      info('Usunięto niedokończony bieg.')
      if(zmiana)zapisz()
    }catch(e){utrata(e)}
  }
  opcja.onclick=async()=>{
    const wlacz=!wspolne()
    if(wlacz&&!confirm('Oznaczyć urządzenie jako wspólne? Usunę zachowane tu biegi i nie będę zostawiać nowych.'))return
    try{
      numer++
      await kolejka
      if(wlacz){
        await oznaczWspolne(true)
        skrytka=czeka=null
        odzysk.hidden=true
      }else await oznaczWspolne(false)
    }catch{return info('Pamięć przeglądarki jest niedostępna. Wpis istnieje tylko w otwartej karcie.')}
    pokazOpcje()
    ladowanie=null
    info(wlacz?BEZ_KOPII:'')
    if(!wlacz)przygotuj()
  }
  pole.addEventListener('input',e=>{
    if(!pola.includes(e.target))return
    zmiana=true
    if(skrytka)zapisz()
    else if(czeka)info('Najpierw przywróć albo usuń niedokończony bieg. Nowe pola nie zastąpią go bez Twojej zgody.')
    else przygotuj()
  })
  if(pole.closest('dialog')||pole.open)przygotuj()
  else pole.addEventListener('toggle',()=>{if(pole.open)przygotuj()})
  return async()=>{
    const cel=skrytka
    if(!cel)return
    skrytka=null
    numer++
    kolejka=kolejka.then(()=>serial(cel,()=>cel.istnieje()&&cel.usun())).then(()=>info('')).catch(utrata)
    return kolejka
  }
}
