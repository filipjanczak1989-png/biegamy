// Wiesław na ekranie: jeden komponent postaci w całym One. Dostaje nazwę stanu i nic więcej, żadnych treści, liczb ani danych osoby.
// Warianty schodzą same: pełna animacja, lekka, nieruchoma, sam tekst. O wyborze decyduje czeslaw/stany.mjs albo osoba w oknie rozmowy.
// Dziś rysuje go dotychczasowy, zatwierdzony rysunek. Nowa grafika wchodzi jako paczka z czeslaw/INTEGRACJA-ALIVE.md, bez zmiany ekranów:
// serwer sprawdza ją (paczka-postaci.mjs) i podaje jej wydanie w <html data-postac>, a rysuje ją widok-paczki.mjs, pobierany dopiero wtedy.
import {STANY,WARIANTY,ileTrwa,naPowierzchni,wariant} from './czeslaw/stany.mjs'

// Rysunek ma osiemnaście póz. Każdy stan ma swoją, a druga liczba to kształt ust, gdy postać akurat nie mówi.
export const POZY=Object.freeze({spoczynek:['gotowy',0],powitanie:['witaj',2],sluchanie:['slucha',0],namysl:['mysli',1],mowienie:['mowi',2],wyjasnianie:['mowi',2],motywowanie:['macha',0],radosc:['smiech',4],
  gratulacje:['brawo',4],troska:['skupienie',0],ostrzezenie:['liczy',1],pozegnanie:['zegnaj',0]})
// portret: głowa i dłoń przy twarzy, do koła. popiersie: ramiona i pełny gest, do karty.
const KADRY={portret:'90 120 580 580',popiersie:'0 130 760 760'}
const KLUCZ='one-wieslaw'
export const WYBORY=Object.freeze([['auto','Automatycznie, zależnie od urządzenia'],['lite','Ruchoma'],['static','Nieruchoma'],['text','Bez postaci, sam tekst']])
const doc=globalThis.document
// Pełna animacja istnieje tylko w paczce, więc tylko wtedy jest ją z czego wybrać.
export const wybory=()=>doc?.documentElement?.dataset?.postacPelna!==undefined?[WYBORY[0],['full','Pełna animacja, dla mocnego komputera'],...WYBORY.slice(1)]:[...WYBORY]
export function wybor(){
  try{const w=globalThis.localStorage?.getItem(KLUCZ);return wybory().some(([k])=>k===w)?w:'auto'}catch{return 'auto'}
}
export function ustawWybor(w){
  try{if(w==='auto')localStorage.removeItem(KLUCZ);else if(WARIANTY.includes(w))localStorage.setItem(KLUCZ,w)}catch{}
  globalThis.dispatchEvent?.(new Event('wieslaw:wybor'))
}
// Rysunek i arkusz pobieramy raz, dopiero gdy pierwszy ekran naprawdę ich użyje.
let zasoby,klatka=null
const wczytaj=()=>zasoby??=Promise.all([fetch('/postac/rysunek.html'),fetch('/postac/rysunek.css'),import('/postac/portret.mjs')]).then(async([r,c,{portret}])=>{
  if(!r.ok||!c.ok)throw Error('Brak rysunku.')
  const scena=new DOMParser().parseFromString(await r.text(),'text/html').querySelector('#scena'),arkusz=new CSSStyleSheet()
  if(!scena)throw Error('Brak rysunku.')
  arkusz.replaceSync(await c.text())
  portret(scena)
  return {scena,arkusz}
}).catch(e=>{zasoby=undefined;throw e})
const mediana=l=>l.toSorted((a,b)=>a-b)[l.length>>1]
// Paczka jest jedna na stronę, a wariant, który raz się nie udał albo był za wolny, nie wraca na żadnym następnym ekranie.
let zPaczki=null,karta=null
const odpadly=new Set,PROG={full:26,lite:40}
// Kto zjechał poza okno albo mignął krócej niż jedna klatka, znika bez żadnego zdarzenia. Dlatego każda nowa postać sprawdza wszystkie poprzednie,
// a sekundę później jeszcze raz, razem z sobą. Moduł z paczki żyje więc najwyżej sekundę dłużej niż jego ekran.
const zyja=new Set
let porzadek=0
function sprzataj(){for(const x of [...zyja])x()}

// miejsce: element, w którym stoi postać. Zwraca {element, stan, usta, mow, zwolnij}. Wywołania przed wczytaniem rysunku są pamiętane.
export function postac(miejsce,{kadr='portret',powierzchnia='one',rozmiar=160}={}){
  const ramka=doc.createElement('div')
  ramka.className='w-postac'
  ramka.dataset.kadr=kadr
  // Co się dzieje, mówi tekst obok. Czytnik ekranu nie dostaje opisu min.
  ramka.setAttribute('aria-hidden','true')
  miejsce.append(ramka)
  const mniej=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  const wydanie=doc.documentElement?.dataset?.postac??null
  let zywa=null,pokazany=null,kolejka=0
  let teraz='spoczynek',usta=null,mowi=false,czesci=null,zastepstwo=null,zwolniona=false,powrot=0,widoczna=true,obserwator=null,byla=false,czeka=false
  // Ekran bywa składany poza stroną i wstawiany gotowy. Postać znika dopiero wtedy, gdy była na stronie i już jej tam nie ma.
  const odeszla=()=>{byla||=ramka.isConnected;return byla&&!ramka.isConnected}
  const jest=()=>wydanie===null?{lite:true,static:true}:{full:!!zPaczki?.full&&!odpadly.has('full'),lite:!!zPaczki?.lite&&!odpadly.has('lite'),static:true}
  const jaki=()=>wariant({wybor:wybor(),jest:jest(),ograniczony:mniej?.matches===true,oszczedzanie:navigator.connection?.saveData===true,rozmiar,karta,rdzenie:navigator.hardwareConcurrency??0,pamiec:navigator.deviceMemory??0,klatka:wydanie===null?klatka:null})
  // Nic się nie liczy, gdy nikt nie patrzy: karta w tle, postać poza ekranem albo World na całym ekranie.
  const niewidac=()=>!widoczna||doc.hidden||!!doc.fullscreenElement&&!doc.fullscreenElement.contains(ramka)
  function narysuj(){
    const w=jaki()
    ramka.dataset.wariant=w==='text'?w:zastepstwo??zywa?.rodzaj??w
    ramka.dataset.stan=teraz
    ramka.hidden=w==='text'||zastepstwo==='brak'
    if(zywa){
      if(pokazany!==teraz)zywa.stan(pokazany=teraz,{sila:1})
      zywa.pauza(w==='text'||niewidac())
    }
    if(!czesci)return
    const [poza,wUstach]=POZY[teraz]
    czesci.scena.dataset.stan=mowi&&poza==='gotowy'?'mowi':poza
    czesci.svg.dataset.usta=String(usta??wUstach)
    czesci.scena.classList.toggle('nieruchoma',w!=='lite'||!widoczna)
    czesci.scena.classList.toggle('wlasneUsta',usta!==null)
  }
  // Mierzymy prawdziwe klatki, gdy postać się rusza. Za wolno: ta i każda następna stoi, a gest zostaje pozą.
  function zmierz(){
    const moja=zywa
    if((wydanie===null?klatka!==null||jaki()!=='lite':!PROG[zywa?.rodzaj])||typeof requestAnimationFrame!=='function')return
    const l=[]
    let bylo=0
    const krok=t=>{
      if(zwolniona||doc.hidden||!widoczna||moja!==zywa)return
      if(bylo)l.push(t-bylo)
      bylo=t
      if(l.length<45)return requestAnimationFrame(krok)
      if(wydanie===null)klatka=mediana(l)
      else if(mediana(l)>PROG[moja.rodzaj]){odpadly.add(moja.rodzaj);return void postaw()}
      narysuj()
    }
    setTimeout(()=>requestAnimationFrame(krok),600)
  }
  // Wygląd z paczki. Moduł, który się nie uruchomił, schodzi o jeden wariant niżej, a portret jest na końcu tej drogi.
  async function postawZPaczki(){
    const nr=++kolejka,widok=await import('./widok-paczki.mjs')
    zPaczki??=await widok.paczka()
    if(zPaczki.full&&karta===null)karta=widok.kartaGraficzna()??''
    const w=jaki()
    if(zwolniona||nr!==kolejka)return
    if(odeszla())return zwolnij()
    // Ekran składany poza stroną: moduł rusza dopiero, gdy ekran na niej stanie.
    if(!ramka.isConnected){czeka=true;return}
    if(w==='text'||zywa?.rodzaj===w)return narysuj()
    zywa?.zwolnij()
    zywa=pokazany=null
    let nowa
    try{nowa=w==='static'?widok.portret(ramka,zPaczki,kadr):await widok.ozywiona(ramka,zPaczki,w,{kadr,ograniczony:mniej?.matches===true})}
    catch(e){
      if(w==='static')throw e
      odpadly.add(w)
      return zwolniona||nr!==kolejka?undefined:postawZPaczki()
    }
    if(zwolniona||nr!==kolejka||odeszla()){
      nowa.zwolnij()
      return odeszla()?zwolnij():undefined
    }
    zywa=nowa
    if(mowi)zywa.mow(true)
    narysuj()
    zmierz()
  }
  async function postaw(){
    if(jaki()==='text'&&(wydanie===null||!zywa)||czesci)return narysuj()
    try{
      if(wydanie!==null)return await postawZPaczki()
      const {scena,arkusz}=await wczytaj()
      if(zwolniona||czesci)return
      const cien=ramka.shadowRoot??ramka.attachShadow({mode:'open'}),kopia=doc.importNode(scena,true)
      cien.adoptedStyleSheets=[arkusz]
      for(const s of kopia.querySelectorAll('svg'))s.setAttribute('viewBox',KADRY[kadr]??KADRY.portret)
      cien.replaceChildren(kopia)
      czesci={scena:kopia,svg:kopia.querySelector('.cz-postac')}
      narysuj()
      zmierz()
    }catch{
      // Bez rysunku zostaje portret, a bez portretu sam tekst obok. Ekran działa dalej w każdym z tych przypadków.
      if(zwolniona||ramka.childElementCount)return
      const o=doc.createElement('img')
      o.src='/media/czeslaw.webp'
      o.alt=''
      o.onerror=()=>{o.remove();zastepstwo='brak';narysuj()}
      if(ramka.shadowRoot){
        o.style.cssText='display:block;width:100%;height:100%;object-fit:cover;object-position:50% 20%'
        ramka.shadowRoot.replaceChildren(o)
      }else ramka.append(o)
      zastepstwo='portret'
      narysuj()
    }
  }
  const zmiana=()=>{if(zwolniona||odeszla())return zwolnij();void postaw()}
  function stan(nazwa,{znakow=0,trwale=false}={}){
    if(zwolniona)return
    clearTimeout(powrot)
    teraz=naPowierzchni(STANY.includes(nazwa)?nazwa:'spoczynek',powierzchnia)
    narysuj()
    const ile=trwale?null:ileTrwa(teraz,znakow)
    if(ile!==null)powrot=setTimeout(()=>{teraz='spoczynek';if(odeszla())zwolnij();else narysuj()},ile)
  }
  function sprawdz(){
    if(odeszla())return zwolnij()
    if(czeka&&ramka.isConnected){czeka=false;void postaw()}
  }
  function zwolnij(){
    zwolniona=true
    zyja.delete(sprawdz)
    clearTimeout(powrot)
    obserwator?.disconnect()
    mniej?.removeEventListener?.('change',zmiana)
    globalThis.removeEventListener?.('wieslaw:wybor',zmiana)
    for(const z of ['visibilitychange','fullscreenchange'])doc.removeEventListener(z,narysuj)
    zywa?.zwolnij()
    zywa=null
    ramka.remove()
  }
  mniej?.addEventListener?.('change',zmiana)
  globalThis.addEventListener?.('wieslaw:wybor',zmiana)
  if(wydanie!==null)for(const z of ['visibilitychange','fullscreenchange'])doc.addEventListener(z,narysuj)
  if(typeof IntersectionObserver==='function'){
    obserwator=new IntersectionObserver(l=>{widoczna=l.at(-1).isIntersecting;sprawdz();if(!zwolniona)narysuj()})
    obserwator.observe(ramka)
  }
  sprzataj()
  zyja.add(sprawdz)
  clearTimeout(porzadek)
  porzadek=setTimeout(sprzataj,1000)
  void postaw()
  return {element:ramka,stan,zwolnij,
    // Usta od 0 do 4 podaje mechanizm głosu. null oddaje je z powrotem pozie.
    usta(n){usta=Number.isInteger(n)&&n>=0&&n<=4?n:null;zywa?.usta(usta??0);narysuj()},
    mow(tak){mowi=!!tak;if(!tak)usta=null;zywa?.mow(mowi);if(!mowi)zywa?.usta(0);narysuj()}}
}
