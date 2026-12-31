// Niezapisane pola po utracie sesji (XXV-01, XXVI-01, XXVIII-02). Cofnięcie zgody i wygaśnięcie zamykają sesję od razu i tak ma zostać.
// Zostaje tylko to, co człowiek sam wpisał: w tej karcie, dla tego samego konta i roli, na tym samym ekranie i dla tej samej osoby.
//   czyje     pola szyfruje klucz konta, który serwer wydaje tylko jego właścicielowi (kluczSzkicu). Inne konto nie ma czym ich otworzyć, a szkic znika;
//   gdzie     sessionStorage tej karty, bo logowanie jest osobną stroną. Na urządzeniu wspólnym nie ma kopii: tylko pamięć karty, do pięciu minut;
//   co        wartości pól i ich nazwy, najwyżej z tytułem formularza. Bez haseł, plików, zaznaczeń (zgody i udostępnienie ustawia się od nowa), bez danych z serwera;
//   zapis     nic nie wysyła się samo. Osoba otwiera formularz, wybiera „Odzyskaj szkic”, sprawdza i zapisuje.
const NAZWA='one-szkic-pol',WLASNE=43200000,WSPOLNE=300000
const POLA='textarea,select,input:not([type=password],[type=file],[type=search],[type=checkbox],[type=hidden],[type=submit],[type=button])'
const tekst=n=>[...n.childNodes].filter(x=>x.nodeType===3).map(x=>x.textContent).join(' ').replace(/\s+/g,' ').trim()
export const etykieta=f=>(f.getAttribute('aria-label')||[...f.labels??[]].map(l=>tekst(l)||l.querySelector('span')?.textContent?.trim()||'').find(Boolean)||f.placeholder||f.name||'').slice(0,120)
const widoczne=root=>[...root.querySelectorAll(POLA)].filter(f=>f.checkVisibility?.()??true)
// Formularz to najbliższy przodek pola, w którym jest przycisk. Filtry i wybór osoby stoją poza nim, więc szkic ich nie rusza.
function formularz(f,root){
  let n=f.parentElement
  while(n&&n!==root&&!n.querySelector('button'))n=n.parentElement
  return n??root
}
const naglowek=n=>(n.querySelector('h1,h2,h3,h4,legend,summary')?.textContent??'').replace(/\s+/g,' ').trim().slice(0,160)
// Pole poznajemy po nazwie i kolejności wśród tak samo nazwanych w tym formularzu.
function spis(gdzie){
  const ile=new Map()
  return widoczne(gdzie).map(f=>{const e=etykieta(f),n=ile.get(e)??0;ile.set(e,n+1);return {f,e,n}})
}
// edycja: pole, w którym ktoś ostatnio pisał. Zapisujemy cały jego formularz, bo data i rodzaj mają wrócić razem z tekstem.
export function zbierz(root,edycja){
  const f=formularz(edycja,root),l=spis(f),glowne=l.find(x=>x.f===edycja)
  if(!glowne?.e)return null
  return {glowne:{e:glowne.e,n:glowne.n},naglowek:naglowek(f),pola:l.filter(({f,e})=>e&&(f.type!=='radio'||f.checked)).map(({f,e,n})=>({e,n,w:f.value}))}
}
// Zwraca listę pól, których nie dało się wstawić, albo null, gdy tego formularza nie ma na ekranie.
export function wstaw(root,{glowne,naglowek:tytul,pola}){
  const kandydaci=[...new Set(widoczne(root).filter(f=>etykieta(f)===glowne.e).map(f=>formularz(f,root)))].filter(f=>spis(f).some(x=>x.e===glowne.e&&x.n===glowne.n))
  const f=kandydaci.length===1?kandydaci[0]:kandydaci.find(k=>naglowek(k)===tytul)
  // Kilka takich samych formularzy i żaden nie jest tym samym: nie zgadujemy, komu ktoś chciał coś napisać.
  if(!f)return null
  const brak=[]
  // Po kolei, bo wybór rodzaju potrafi pokazać następne pola.
  for(const p of pola){
    const c=spis(f).find(x=>x.e===p.e&&x.n===p.n)?.f
    if(!c||c.disabled||c.readOnly||c.tagName==='SELECT'&&![...c.options].some(o=>o.value===p.w)){if(p.w)brak.push(p.e);continue}
    if(c.type==='radio'){if(c.value!==p.w)continue;c.checked=true}
    else if(c.value===p.w)continue
    else c.value=p.w
    for(const n of ['input','change'])c.dispatchEvent(new Event(n,{bubbles:true}))
  }
  return brak
}
const hex=t=>Uint8Array.from(t.match(/../g)??[],x=>parseInt(x,16)),b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),zB64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0))
const klucz=async kod=>crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',new Uint8Array([...new TextEncoder().encode('one-szkic-pol-1'),...hex(kod)])),'AES-GCM',false,['encrypt','decrypt'])
export async function zamknij(kod,owner,rekord){
  const iv=crypto.getRandomValues(new Uint8Array(12)),dodatek=new TextEncoder().encode(owner)
  return JSON.stringify({v:1,iv:b64(iv),t:b64(await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:dodatek},await klucz(kod),new TextEncoder().encode(JSON.stringify(rekord))))})
}
export async function otworz(kod,owner,zapis){
  try{
    const z=JSON.parse(zapis)
    return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:zB64(z.iv),additionalData:new TextEncoder().encode(owner)},await klucz(kod),zB64(z.t))))
  }catch{return null}
}
export const ownerSzkicu=k=>JSON.stringify(['one-szkic-1-',k.org,k.konto,k.rola])
const wazny=(r,teraz)=>r?.v===1&&Array.isArray(r.form?.pola)&&r.form.pola.length>0&&teraz>=r.czas-60000&&teraz<r.do

// api: żądania panelu. magazyn: sessionStorage. wspolne(): urządzenie oznaczone jako wspólne. pasek(rekord|null): rysuje albo chowa kartę ze szkicem.
export function szkicPol({api,magazyn,wspolne,pasek,teraz=()=>Date.now()}){
  let konto=null,ochrona=null,kopia=null,nr=0
  const schowaj=()=>{try{magazyn.removeItem(NAZWA)}catch{}}
  function zapomnij(){nr++;kopia=null;schowaj();pasek(null)}
  // Bez klucza (rola, konfiguracja) zostaje pamięć karty.
  async function przygotuj(){
    if(ochrona||!konto||wspolne()||!globalThis.crypto?.subtle)return
    const kto=konto
    try{const d=await api('kluczSzkicu');if(kto===konto)ochrona=d?.owner===kto?d.kod:'brak'}catch{if(kto===konto)ochrona='brak'}
  }
  // Wołane w czasie pisania. null znaczy, że nie ma już czego chronić: zapisano albo cofnięto zmiany.
  async function pamietaj(rekord){
    const moj=++nr
    if(!rekord||!konto){if(!kopia?.poUtracie){kopia=null;schowaj()}return}
    kopia={v:1,kto:konto,czas:teraz(),do:teraz()+(wspolne()?WSPOLNE:WLASNE),...rekord}
    if(wspolne())return schowaj()
    await przygotuj()
    if(moj!==nr||!/^[a-f0-9]{32}$/.test(ochrona??''))return
    const zapis=await zamknij(ochrona,konto,kopia)
    if(moj===nr&&!wspolne())try{magazyn.setItem(NAZWA,zapis)}catch{}
  }
  // Sesji już nie ma. Zwraca, czy jest co odzyskać po zalogowaniu.
  // zapis: polecenie, którego odpowiedź zginęła. Ponowione z tym samym numerem nie tworzy drugiego wpisu.
  function utrata(rekord,niepewny=false,zapis=null){
    if(rekord&&konto)kopia={v:1,kto:konto,czas:teraz(),do:teraz()+(wspolne()?WSPOLNE:WLASNE),...rekord}
    if(!kopia)return false
    // Druga utrata z rzędu (sygnał, a potem 401) nie może zapomnieć, że zapis był niepewny.
    kopia={...kopia,poUtracie:true,niepewny:niepewny||!rekord&&!!kopia.niepewny,...(zapis?{zapis}:{})}
    if(!wspolne()&&/^[a-f0-9]{32}$/.test(ochrona??'')){
      const moj=++nr,k=ochrona,kto=konto,r=kopia
      void zamknij(k,kto,r).then(z=>{if(moj===nr)try{magazyn.setItem(NAZWA,z)}catch{}})
    }
    ochrona=null
    return true
  }
  // Ktoś wszedł. To samo konto w tej samej roli dostaje swój szkic, każde inne kasuje go bez czytania.
  async function wejscie(k){
    const owner=ownerSzkicu(k)
    if(owner===konto&&!kopia?.poUtracie)return
    konto=owner
    ochrona=null
    // Klucz od razu po wejściu: gdy sesja padnie, zanim ktoś wpisze pierwszą literę, serwer już go nie wyda.
    if(['zawodnik','trener'].includes(k.rola))await przygotuj();else ochrona='brak'
    if(konto!==owner)return
    if(kopia&&kopia.kto!==owner){zapomnij();return}
    if(!kopia){
      let zapis=null
      try{zapis=magazyn.getItem(NAZWA)}catch{}
      if(!zapis)return pasek(null)
      // Na urządzeniu wspólnym klucza nie pobieramy, więc dawna kopia znika tak samo jak cudza.
      const moj=++nr
      await przygotuj()
      const r=/^[a-f0-9]{32}$/.test(ochrona??'')?await otworz(ochrona,owner,zapis):null
      if(moj!==nr||konto!==owner)return
      if(!r||r.kto!==owner)return zapomnij()
      kopia={...r,poUtracie:true}
    }
    if(!wazny(kopia,teraz()))return zapomnij()
    pasek(kopia)
  }
  // miejsce: {ekran, osoba} otwarte teraz. Szkic wraca tylko do tego samego ekranu i tej samej osoby.
  function odzyskaj(root,miejsce){
    if(!kopia||!wazny(kopia,teraz())){zapomnij();return 'minął czas'}
    if(kopia.kto!==konto){zapomnij();return 'inne konto'}
    if(kopia.ekran!==miejsce.ekran||(kopia.osoba??null)!==(miejsce.osoba??null))return 'inne miejsce'
    const {form,zapis=null}=kopia,brak=wstaw(root,form)
    if(!brak)return 'brak formularza'
    kopia=null
    schowaj()
    pasek(null)
    return {brak,zapis}
  }
  return {pamietaj,utrata,wejscie,odzyskaj,zapomnij,przygotuj,jest:()=>!!kopia?.poUtracie,czas:()=>kopia?.do??0}
}
