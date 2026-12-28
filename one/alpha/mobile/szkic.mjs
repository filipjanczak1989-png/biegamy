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
    id,istnieje:()=>!!poprzedni,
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
  <p>Urządzenie współdzielone? Pozostań przy schowku karty. Po utracie dostępu do sieci schowek znika po 5 minutach lub po zamknięciu.</p>
  <button type="button" class="prywatny">To moje prywatne urządzenie</button>
  <button type="button" hidden class="przywroc">Przywróć mój bieg</button>
  <button type="button" hidden class="wylacz">Wyłącz ochronę i usuń prywatną kopię</button>
  <details><summary>Chroń lub odzyskaj wpis</summary>
  <p>Szyfrowana kopia na tym urządzeniu przez 48 godzin od ostatniej zmiany. Zapisz jednorazowo pokazany klucz poza tym telefonem. Bez niego odzyskanie nie będzie możliwe.</p>
  <button type="button">Włącz ochronę</button>
  <button type="button">Odzyskaj szkic</button>
  <button type="button" hidden>Usuń kopię</button></details>
  <label>Notatka tylko do szkicu<textarea maxlength="1200" autocomplete="off" spellcheck="false" autocorrect="off"></textarea></label>
  <small>Notatka nie trafi do dziennika. Po zapisie biegu kopia zostanie usunięta.</small>
  <p role="status">Tylko w otwartym formularzu.</p>`
  pole.append(box)
  box.querySelector('p').className='zakres'
  const [start,wroc,usun]=box.querySelector('details').querySelectorAll('button')
  const stan=box.querySelector('[role=status]')
  pola.push(box.querySelector('textarea'))
  for(const f of pola)f.autocomplete='off'
  try{sprzataj(localStorage)}catch{}
  let skrytka,kolejka=Promise.resolve(),numer=0,zmiana=false
  // Pokazuj status nad przyciskiem zapisu także wtedy, gdy dolna część formularza jest poza ekranem.
  const komunikat=document.createElement('small')
  komunikat.className='stan-kopii'
  pole.querySelector('.wiersz').before(komunikat)
  const info=t=>{
    stan.textContent=t
    pole.dataset.kopia=t.startsWith('Zapisano lokalny')?'tak':'nie'
    komunikat.textContent=pole.dataset.kopia==='tak'?'Zapisano lokalny szkic · brak potwierdzenia w dzienniku':t
  }
  info('Edytujesz. Włącz prywatną ochronę poniżej albo pozostań przy schowku karty.')
  const prywatny=box.querySelector('.prywatny'),odzysk=box.querySelector('.przywroc'),wylacz=box.querySelector('.wylacz')
  const opcje=box.querySelector('details')
  let preferencja,schron,aktywny=false
  const serial=(cel,fn)=>navigator.locks?navigator.locks.request(cel.id,fn):fn()
  async function przygotuj(wlacz){
    if(aktywny||skrytka)return
    aktywny=true
    prywatny.disabled=true
    try{
      const owner=kontekst(await api('kontekst'))
      preferencja='one-prywatny-'+hex(await crypto.subtle.digest('SHA-256',enc.encode(owner)))
      if(!wlacz&&!localStorage.getItem(preferencja))return
      if(!navigator.locks)throw Error('Brak blokady')
      const dane=await api('kluczSzkicu')
      if(dane.owner!==owner||!pole.isConnected||skrytka||document.hidden)throw Error()
      const cel=await sejf(dane.kod,owner,localStorage)
      if(!pole.isConnected||skrytka||document.hidden)throw Error()
      if(wlacz)localStorage.setItem(preferencja,'1')
      if(localStorage.getItem(preferencja)!=='1')throw Error('Pamięć niedostępna')
      schron=cel
      box.querySelector('.zakres').textContent='Prywatny profil · kopia do 48 godzin. Wymaga dostępu do tego konta.'
      prywatny.hidden=opcje.hidden=true
      wylacz.hidden=false
      if(cel.istnieje()){
        odzysk.hidden=false
        const przejdz=document.createElement('button')
        przejdz.type='button'
        przejdz.textContent='Przejdź do odzyskiwania'
        przejdz.onclick=()=>{odzysk.scrollIntoView({block:'center'});odzysk.focus()}
        komunikat.after(przejdz)
        const obserwator=new MutationObserver(()=>{
          if(odzysk.hidden){przejdz.remove();obserwator.disconnect()}
        })
        obserwator.observe(odzysk,{attributes:true,attributeFilter:['hidden']})
        info('Masz prywatny szkic. Odzyskaj go albo usuń. Nowe pola nie nadpiszą kopii.')
      }else{
        skrytka=cel
        info('Ochrona prywatna włączona · 48 godzin od ostatniej zmiany.')
        if(zmiana||Number(pola[2].value)||Number(pola[3].value))zapisz()
      }
    }catch{info('Brak ochrony lokalnej. Sprawdź logowanie, dostęp do pamięci i konfigurację One. Nie zamykaj formularza.')}
    finally{prywatny.disabled=aktywny=false}
  }
  prywatny.onclick=()=>{
    if(confirm('Tylko na własnym profilu. Automatycznie szyfruj jeden szkic biegu z notatką przez 48 godzin od zmiany. Po wylogowaniu kopia pozostanie. Do odzyskania potrzebujesz internetu i tego samego uprawnionego konta. Włączyć?'))przygotuj(true)
  }
  odzysk.onclick=async()=>{
    if(zmiana&&!confirm('Zastąpić bieżące pola własnym szkicem?'))return
    odzysk.disabled=true
    try{
      const przed=odczyt().join('\0')
      const owner=kontekst(await api('kontekst'))
      const dane=await api('kluczSzkicu')
      const cel=await sejf(dane.kod,owner,localStorage)
      if(dane.owner!==owner||cel.id!==schron.id)throw Error()
      const wartosci=await cel.czytaj()
      if(kontekst(await api('kontekst'))!==owner||!pole.isConnected||document.hidden||przed!==odczyt().join('\0')||wylacz.hidden)throw Error()
      pola.forEach((f,i)=>{f.value=wartosci[i]})
      pola[1].dispatchEvent(new Event('input',{bubbles:true}))
      schron=skrytka=cel
      odzysk.hidden=true
      info('Zapisano lokalny szkic. Odzyskano pola. Sprawdź dziennik przed wysłaniem.')
    }catch{info('Nie odtworzono kopii. Sprawdź ważność szkicu, konto i połączenie.')}
    finally{odzysk.disabled=false}
  }
  wylacz.onclick=async()=>{
    if(!confirm('Usunąć prywatną kopię i wyłączyć automatyczne szkice na tym profilu?'))return
    try{
      numer++
      await kolejka
      await serial(schron,()=>schron.usun())
      skrytka=schron=null
      localStorage.removeItem(preferencja)
      wylacz.hidden=odzysk.hidden=true
      prywatny.hidden=opcje.hidden=false
      box.querySelector('.zakres').textContent='Schowek karty · 5 minut po ukryciu formularza.'
      info('Usunięto kopię. Pozostał tylko formularz.')
    }catch{utrata()}
  }
  if(pole.closest('dialog')||pole.open)przygotuj(false)
  else pole.addEventListener('toggle',()=>{if(pole.open&&!schron)przygotuj(false)})

  const utrata=e=>info(e?.message==='Konflikt'?'Konflikt zmian. Inna karta zmieniła kopię. Zachowaj bieżące pola.':'Brak potwierdzenia kopii. Sprawdź miejsce i inne karty. Nie zamykaj formularza.')
  const odczyt=()=>pola.map(f=>f.value)
  function zapisz(){
    if(!skrytka)return
    const cel=skrytka,n=++numer
    info('Szyfruję zmiany…')
    kolejka=kolejka.then(async()=>{
      if(n!==numer)return
      await serial(cel,()=>cel.zapisz(odczyt()))
      if(n===numer)info('Zapisano lokalny szkic · zaszyfrowany na urządzeniu. Trening czeka na zapis w One.')
    }).catch(utrata)
  }
  pole.addEventListener('input',e=>{
    if(pola.includes(e.target)){zmiana=true;if(!skrytka)info(schron?'Przywróć lub usuń wcześniejszy szkic. Nowe pola są tylko w karcie.':'Edytujesz. Brak kopii nowych pól.');zapisz()}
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
  async function zakoncz(){
    if(!skrytka)return
    const cel=skrytka
    skrytka=null
    numer++
    kolejka=kolejka.then(()=>{
      return serial(cel,()=>cel.usun()).then(()=>{
      info('Usunięto kopię. Wpis jest tylko w formularzu.')
      usun.hidden=true
      start.hidden=wroc.hidden=false
      })
    }).catch(utrata)
    return kolejka
  }
  usun.onclick=()=>{if(confirm('Usunąć zaszyfrowaną kopię z tego urządzenia?'))zakoncz()}
  return zakoncz
}
