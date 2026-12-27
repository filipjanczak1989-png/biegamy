// JAN-003 • klucz losowy pozostaje u zawodnika. Nie serializujemy DOM ani sesji.
const enc=new TextEncoder()
const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('')
const bytes=s=>Uint8Array.from(s.match(/../g),p=>parseInt(p,16))
const grupa='one-szkic-1-'
const limit=48*3600000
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
    async zapisz(pola){
      const iv=crypto.getRandomValues(new Uint8Array(12))
      const doKiedy=czas()+limit
      const tekst=enc.encode(JSON.stringify({pola,doKiedy}))
      const dane=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData},key,tekst)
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
      if(doKiedy<=czas()||doKiedy!==r.doKiedy||!Array.isArray(pola)||pola.length!==7||pola.some(x=>typeof x!=='string'))throw Error('Nieaktualne')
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
export function szkic(pole,pola,api){
  const box=document.createElement('section')
  box.className='alpha-szkic'
  box.innerHTML=`<h3>Szkic biegu</h3>
  <p>Bez ochrony zamknięcie aplikacji może usunąć wpis. Włącz ochronę online, zanim stracisz sieć.</p>
  <details><summary>Chroń lub odzyskaj wpis</summary>
  <p>Szyfrowana kopia na tym urządzeniu przez 48 godzin od ostatniej zmiany. Zapisz jednorazowo pokazany klucz poza tym telefonem. Bez niego odzyskanie nie będzie możliwe.</p>
  <button type="button">Włącz ochronę</button>
  <button type="button">Odzyskaj szkic</button>
  <button type="button" hidden>Usuń kopię</button></details>
  <label>Notatka tylko do szkicu<textarea maxlength="1200" autocomplete="off" spellcheck="false" autocorrect="off"></textarea></label>
  <small>Notatka nie trafi do dziennika. Po zapisie biegu kopia zostanie usunięta.</small>
  <p role="status">Tylko w otwartym formularzu.</p>`
  pole.append(box)
  const [start,wroc,usun]=box.querySelectorAll('button')
  const stan=box.querySelector('[role=status]')
  pola.push(box.querySelector('textarea'))
  for(const f of pola)f.autocomplete='off'
  try{sprzataj(localStorage)}catch{}
  let skrytka,kolejka=Promise.resolve(),numer=0,zmiana=false
  const info=t=>stan.textContent=t
  const utrata=()=>info('Brak potwierdzenia kopii. Sprawdź miejsce i inne karty. Nie zamykaj formularza.')
  const odczyt=()=>pola.map(f=>f.value)
  function zapisz(){
    if(!skrytka)return
    const cel=skrytka,n=++numer
    info('Szyfruję zmiany…')
    kolejka=kolejka.then(async()=>{
      if(n!==numer)return
      await cel.zapisz(odczyt())
      if(n===numer)info('Szkic zaszyfrowany na urządzeniu. Trening czeka na zapis w One.')
    }).catch(utrata)
  }
  pole.addEventListener('input',e=>{
    if(pola.includes(e.target)){zmiana=true;zapisz()}
  })
  async function otworz(nowy){
    start.disabled=wroc.disabled=true
    try{
      const kto=async()=>kontekst(await api('kontekst'))
      const owner=await kto()
      if(!pole.isConnected||document.hidden)return
      if(!nowy&&zmiana&&!confirm('Zastąpić bieżący formularz odzyskanym wpisem?'))return
      const kod=nowy?nowyKod():prompt('Podaj klucz szkicu. Nie wpisuj hasła do konta.')
      if(!kod)return
      if(nowy&&!confirm('Zapisz ten klucz w bezpiecznym miejscu poza telefonem. Po zamknięciu nie pokażę go ponownie.\n\n'+kod+'\n\nZapisano klucz?'))return
      const cel=await sejf(kod,owner,localStorage)
      const wartosci=nowy?null:await cel.czytaj()
      if(await kto()!==owner||!pole.isConnected||document.hidden)throw Error()
      if(wartosci){
        pola.forEach((f,i)=>{f.value=wartosci[i]})
        pola[1].dispatchEvent(new Event('input',{bubbles:true}))
        info('Odzyskano szkic. Porównaj dziennik przed zapisaniem biegu.')
      }
      skrytka=cel
      start.hidden=wroc.hidden=true
      usun.hidden=false
      if(nowy)zapisz()
    }catch{info('Sprawdź połączenie, konto, ważność szkicu i klucz. Nie zmieniono wpisu.')}
    finally{start.disabled=wroc.disabled=false}
  }
  start.onclick=()=>otworz(true)
  wroc.onclick=()=>otworz(false)
  function zakoncz(){
    if(!skrytka)return
    const cel=skrytka
    skrytka=null
    numer++
    kolejka=kolejka.then(()=>{
      cel.usun()
      info('Usunięto kopię. Wpis jest tylko w formularzu.')
      usun.hidden=true
      start.hidden=wroc.hidden=false
    }).catch(utrata)
    return kolejka
  }
  usun.onclick=()=>{if(confirm('Usunąć zaszyfrowaną kopię z tego urządzenia?'))zakoncz()}
  return zakoncz
}
