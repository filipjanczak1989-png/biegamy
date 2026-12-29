// Port routera. Tylko autoryzowany gospodarz przekazuje klucz i bieżący stan zgody.
const enc=new TextEncoder()
const hex=b=>Array.from(new Uint8Array(b),n=>n.toString(16).padStart(2,'0')).join('')
const fail=m=>{throw Error(m)}
const text=v=>typeof v==='string'&&v.length<=256
const id=v=>text(v)&&v.length>0||Number.isSafeInteger(v)&&v>=0
const fields=(o,reguly)=>{
  if(!o||Object.getPrototypeOf(o)!==Object.prototype)fail('Format')
  for(const [k,v] of Object.entries(o))
    if(!Object.hasOwn(reguly,k)||!reguly[k](v))fail('Pole')
  return true
}
const scalar=v=>text(v)||typeof v==='boolean'||Number.isFinite(v)||v===null
const list=f=>v=>Array.isArray(v)&&v.length<=256&&v.every(f)
const date=v=>text(v)&&/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().startsWith(v)
const values=v=>v&&Object.getPrototypeOf(v)===Object.prototype&&Object.entries(v).every(([k,x])=>
  /^[a-zA-Z][\w-]{0,47}$/.test(k)&&!['constructor','prototype'].includes(k)&&(scalar(x)||list(scalar)(x)))
const place={ekran:id,trening:id,tydzien:date,data:date,filtry:values,analiza:id,porownanie:list(id),
  znajomy:id,wpis:id,zawodnik:id,przewiniecie:v=>Number.isFinite(v)&&v>=0&&v<=1e8}
const dozwolone=new Set('data start godzina rodzaj sport miejsce dystans km metry czas ruch calkowity oficjalny tempo tempoRuchu odczucie samopoczucie tetno moc kadencja kalorie przewyzszenie zrodlo status zawodnik tydzien powtorzenia przerwy cel strefa obciazenie'.split(' '))
const wiersz=new Set('typ rodzajOdcinka ile m metry km czas tempo dystans ruch przerwa rodzaj cel'.split(' '))
const ogranicz=lista=>v=>values(v)&&Object.keys(v).every(k=>lista.has(k))
const form={rodzaj:v=>['bieg','zawody','bieznia','trener','ocr','fit','gpx','tcx'].includes(v),
  pola:ogranicz(dozwolone),odcinki:list(ogranicz(wiersz)),poprawione:list(k=>dozwolone.has(k)),notatka:v=>typeof v==='string'&&v.length<=4000,
  nagrody:v=>typeof v==='boolean',operacja:id,wynik:v=>['edycja','nieznany','konflikt'].includes(v)}
export function sprawdzStan(typ,d){
  if(typ==='miejsce'&&fields(d,place)&&d.ekran)return
  if(typ==='formularz'&&fields(d,form)&&d.rodzaj&&d.pola)return
  fail('Format')
}
const transakcja=async fn=>(await import('/bez-internetu.mjs')).transakcjaKopii(fn)
export async function pamiec({owner,kod,typ='miejsce',aktualna,zgodaFormularza,transakcjaKopii=transakcja}){
  if(!text(owner)||!owner||typeof kod!=='string'||!/^[a-f0-9]{32}$/.test(kod)||
    !['miejsce','formularz'].includes(typ)||typeof aktualna!=='function')fail('Dostęp')
  const sprawdz=()=>{if(zamkniety||aktualna()!==true||typ==='formularz'&&zgodaFormularza?.()!==true)fail('Dostęp')}
  const aad=enc.encode(JSON.stringify(['one-powrot',owner,typ]))
  const key=await crypto.subtle.importKey('raw',Uint8Array.from(kod.match(/../g),x=>parseInt(x,16)),'AES-GCM',false,['encrypt','decrypt'])
  const slot='one-szkic-1-powrot-'+hex(await crypto.subtle.digest('SHA-256',enc.encode(JSON.stringify([owner,typ,kod]))))
  let znany,epoch=0,zamkniety=false
  async function operacja(fn){
    const n=epoch
    const guard=()=>{sprawdz();if(n!==epoch)fail('Nieaktualne')}
    guard()
    let wynik
    const wspolne=await transakcjaKopii(s=>{
      guard()
      if(!s.wspolne)wynik=fn(s.kopie,s.kopie[slot]??null)
    })
    if(wspolne)fail('Wspólne')
    guard()
    return wynik
  }
  let kolejka=Promise.resolve()
  const zlec=fn=>{
    const n=epoch
    const p=kolejka.then(()=>n===epoch?fn():fail('Nieaktualne')).then(w=>{
      sprawdz()
      if(n!==epoch)fail('Nieaktualne')
      return w
    })
    kolejka=p.catch(()=>{})
    return p
  }
  async function odczyt(){
    const n=epoch
    const raw=await operacja((_,v)=>v)
    if(raw===null){znany=null;return null}
    const o=JSON.parse(raw)
    if(o.v!==1)fail('Wersja')
    const dane=await crypto.subtle.decrypt({name:'AES-GCM',iv:Uint8Array.from(o.iv),additionalData:aad},key,
      Uint8Array.from(atob(o.dane),x=>x.charCodeAt(0)))
    const w=JSON.parse(new TextDecoder().decode(dane))
    if(w.v!==1||w.doKiedy!==o.doKiedy||!(w.doKiedy>Date.now()))fail('Wygasło')
    sprawdzStan(typ,w.stan)
    if(n!==epoch||await operacja((_,v)=>v)!==raw||n!==epoch)fail('Konflikt')
    sprawdz()
    znany=raw
    return w.stan
  }
  async function zapisz(stan){
    const n=epoch
    if(znany===undefined)fail('Najpierw odczytaj')
    let raw=null
    if(stan!==null){
      sprawdzStan(typ,stan)
      const doKiedy=Date.now()+48*3600000,iv=crypto.getRandomValues(new Uint8Array(12))
      const tekst=enc.encode(JSON.stringify({v:1,doKiedy,stan}))
      if(tekst.length>16000)fail('Rozmiar')
      const dane=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad},key,tekst)
      raw=JSON.stringify({v:1,doKiedy,iv:[...iv],dane:btoa(String.fromCharCode(...new Uint8Array(dane)))})
    }
    if(n!==epoch)fail('Nieaktualne')
    await operacja((kopie,teraz)=>{
      if(teraz!==znany)fail('Konflikt')
      if(raw===null)delete kopie[slot]
      else kopie[slot]=raw
    })
    znany=raw
  }
  return Object.freeze({
    odczytaj:()=>zlec(odczyt),
    zapisz:stan=>{const kopia=structuredClone(stan);return zlec(()=>zapisz(kopia))},
    anuluj:()=>{epoch++;znany=undefined},
    async wycofaj(){
      zamkniety=true;epoch++;znany=undefined
      await transakcjaKopii(s=>{delete s.kopie[slot]})
    }
  })
}
// Każda nawigacja anuluje oczekujące wznowienie. Router sprawdza ACL i gotowość listy.
export function powroty(){
  let biezacy
  function anuluj(){biezacy?.abort()}
  return {anuluj,async przywroc(port,przygotuj,pokaz){
    anuluj()
    const {signal}=biezacy=new AbortController()
    const stan=await port.odczytaj()
    if(!stan||signal.aborted)return false
    const widok=await przygotuj(stan,signal)
    if(!widok||signal.aborted)return false
    pokaz(widok,stan.przewiniecie??0)
    return true
  }}
}

// Dostęp po zalogowaniu. Zmiana rewizji zgody lub sesji musi unieważnić aktualna().
export async function dlaZawodnika(api,{typ='miejsce',aktualna,zgodaFormularza,signal,bladUsuwania}){
  const kto=api.kto?.()
  const wazna=()=>!signal?.aborted&&kto!=null&&api.kto()===kto&&aktualna()===true
  if(!wazna())fail('Dostęp')
  const k=await api('kontekst')
  if(!wazna()||k.rola!=='zawodnik'||!k.org||!k.konto)fail('Dostęp')
  const owner=JSON.stringify(['one-szkic-1-',k.org,k.konto,k.rola])
  const dane=await api('kluczSzkicu')
  if(!wazna()||dane.owner!==owner)fail('Dostęp')
  const port=await pamiec({owner,kod:dane.kod,typ,aktualna:wazna,
    zgodaFormularza:()=>k.zdrowie?.odczucia===true&&zgodaFormularza?.()===true})
  if(!wazna())fail('Dostęp')
  if(typ==='formularz'){
    if(k.zdrowie?.odczucia===false||zgodaFormularza?.()===false){
      await port.wycofaj()
      fail('Dostęp')
    }
    if(k.zdrowie?.odczucia!==true||zgodaFormularza?.()!==true)fail('Dostęp')
    if(!signal||!globalThis.BroadcastChannel||typeof bladUsuwania!=='function')fail('Brak nadzoru zgody')
    const kanal=new BroadcastChannel('one-odczucia')
    kanal.onmessage=e=>{
      if(e.data!==k.konto)return
      kanal.close()
      port.wycofaj().catch(bladUsuwania)
    }
    signal.addEventListener('abort',()=>kanal.close(),{once:true})
  }
  return port
}

// Obejmuje również dekodowanie po zniknięciu pola pliku oraz zapis przy zmianie trasy.
export function chronPrace(signal,powod='import'){
  if(signal.aborted)fail('Nieaktualne')
  const blokuj=e=>{e.preventDefault();e.powod=powod}
  globalThis.addEventListener('one-przed-aktualizacja',blokuj,{signal})
  return ()=>globalThis.removeEventListener('one-przed-aktualizacja',blokuj)
}
