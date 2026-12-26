// Wiesław na ekranie: jeden komponent postaci w całym One. Dostaje nazwę stanu i nic więcej, żadnych treści, liczb ani danych osoby.
// Warianty schodzą same: pełna animacja, lekka, nieruchoma, sam tekst. O wyborze decyduje czeslaw/stany.mjs albo osoba w oknie rozmowy.
// Dziś rysuje go dotychczasowy, zatwierdzony rysunek. Nowa grafika wejdzie jako paczka z czeslaw/INTEGRACJA-ALIVE.md, bez zmiany ekranów.
import {STANY,WARIANTY,ileTrwa,naPowierzchni,wariant} from './czeslaw/stany.mjs'

// Rysunek ma osiemnaście póz. Każdy stan ma swoją, a druga liczba to kształt ust, gdy postać akurat nie mówi.
export const POZY=Object.freeze({spoczynek:['gotowy',0],powitanie:['witaj',2],sluchanie:['slucha',0],namysl:['mysli',1],mowienie:['mowi',2],wyjasnianie:['mowi',2],motywowanie:['macha',0],radosc:['smiech',4],
  gratulacje:['brawo',4],troska:['skupienie',0],ostrzezenie:['liczy',1],pozegnanie:['zegnaj',0]})
// portret: głowa i dłoń przy twarzy, do koła. popiersie: ramiona i pełny gest, do karty.
const KADRY={portret:'90 120 580 580',popiersie:'0 130 760 760'}
const KLUCZ='one-wieslaw'
export const WYBORY=Object.freeze([['auto','Automatycznie, zależnie od urządzenia'],['lite','Ruchoma'],['static','Nieruchoma'],['text','Bez postaci, sam tekst']])
const doc=globalThis.document
export function wybor(){
  try{const w=globalThis.localStorage?.getItem(KLUCZ);return WYBORY.some(([k])=>k===w)?w:'auto'}catch{return 'auto'}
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

// miejsce: element, w którym stoi postać. Zwraca {element, stan, usta, mow, zwolnij}. Wywołania przed wczytaniem rysunku są pamiętane.
export function postac(miejsce,{kadr='portret',powierzchnia='one',rozmiar=160}={}){
  const ramka=doc.createElement('div')
  ramka.className='w-postac'
  ramka.dataset.kadr=kadr
  // Co się dzieje, mówi tekst obok. Czytnik ekranu nie dostaje opisu min.
  ramka.setAttribute('aria-hidden','true')
  miejsce.append(ramka)
  const mniej=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  let teraz='spoczynek',usta=null,mowi=false,czesci=null,zastepstwo=null,zwolniona=false,powrot=0,widoczna=true,obserwator=null,byla=false
  // Ekran bywa składany poza stroną i wstawiany gotowy. Postać znika dopiero wtedy, gdy była na stronie i już jej tam nie ma.
  const odeszla=()=>{byla||=ramka.isConnected;return byla&&!ramka.isConnected}
  const jaki=()=>wariant({wybor:wybor(),jest:{lite:true,static:true},ograniczony:mniej?.matches===true,oszczedzanie:navigator.connection?.saveData===true,rozmiar,rdzenie:navigator.hardwareConcurrency??0,pamiec:navigator.deviceMemory??0,klatka})
  function narysuj(){
    const w=jaki()
    ramka.dataset.wariant=w==='text'?w:zastepstwo??w
    ramka.dataset.stan=teraz
    ramka.hidden=w==='text'||zastepstwo==='brak'
    if(!czesci)return
    const [poza,wUstach]=POZY[teraz]
    czesci.scena.dataset.stan=mowi&&poza==='gotowy'?'mowi':poza
    czesci.svg.dataset.usta=String(usta??wUstach)
    czesci.scena.classList.toggle('nieruchoma',w!=='lite'||!widoczna)
    czesci.scena.classList.toggle('wlasneUsta',usta!==null)
  }
  // Mierzymy prawdziwe klatki, gdy postać się rusza. Za wolno: ta i każda następna stoi, a gest zostaje pozą.
  function zmierz(){
    if(klatka!==null||jaki()!=='lite'||typeof requestAnimationFrame!=='function')return
    const l=[]
    let bylo=0
    const krok=t=>{
      if(zwolniona||doc.hidden||!widoczna)return
      if(bylo)l.push(t-bylo)
      bylo=t
      if(l.length<45)return requestAnimationFrame(krok)
      klatka=mediana(l)
      narysuj()
    }
    setTimeout(()=>requestAnimationFrame(krok),600)
  }
  async function postaw(){
    if(jaki()==='text'||czesci)return narysuj()
    try{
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
      ramka.append(o)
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
  function zwolnij(){
    zwolniona=true
    clearTimeout(powrot)
    obserwator?.disconnect()
    mniej?.removeEventListener?.('change',zmiana)
    globalThis.removeEventListener?.('wieslaw:wybor',zmiana)
    ramka.remove()
  }
  mniej?.addEventListener?.('change',zmiana)
  globalThis.addEventListener?.('wieslaw:wybor',zmiana)
  if(typeof IntersectionObserver==='function'){
    obserwator=new IntersectionObserver(l=>{widoczna=l.at(-1).isIntersecting;if(odeszla())return zwolnij();narysuj()})
    obserwator.observe(ramka)
  }
  void postaw()
  return {element:ramka,stan,zwolnij,
    // Usta od 0 do 4 podaje mechanizm głosu. null oddaje je z powrotem pozie.
    usta(n){usta=Number.isInteger(n)&&n>=0&&n<=4?n:null;narysuj()},
    mow(tak){mowi=!!tak;if(!tak)usta=null;narysuj()}}
}
