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


// Niezmienione portrait.svg z Alive VIII. Tylko Director bez odrębnej paczki.
// Każda instancja ma własne identyfikatory gradientów.
const alive="\n<svg class=\"coach\" viewBox=\"0 0 430 470\" role=\"img\" aria-label=\"Wiesław · koncepcja rysunkowa trenera z siwym wąsem i pomarańczową opaską\">\n<defs>\n<linearGradient id=\"warm\" x2=\"1\" y2=\".3\"><stop stop-color=\"#f8b884\"/><stop offset=\".48\" stop-color=\"#f7ad79\"/><stop offset=\"1\" stop-color=\"#c5694a\"/></linearGradient>\n<linearGradient id=\"jacket\" x2=\"1\" y2=\".5\"><stop stop-color=\"#396073\"/><stop offset=\".6\" stop-color=\"#182e40\"/><stop offset=\"1\" stop-color=\"#0b1828\"/></linearGradient>\n<linearGradient id=\"stripe\"><stop stop-color=\"#ffac46\"/><stop offset=\".6\" stop-color=\"#ff681b\"/><stop offset=\"1\" stop-color=\"#bb3f19\"/></linearGradient>\n</defs>\n<g class=\"bust\">\n<path fill=\"url(#jacket)\" d=\"M5 470L24 370Q30 337 84 321L160 294H277L355 320Q402 332 413 392L429 470Z\"/>\n<path fill=\"#101e2c\" d=\"M81 322L136 306 199 407 307 305 358 322 317 439 317 470H88Z\"/>\n<path fill=\"#f46a20\" d=\"M5 470L22 375Q27 343 74 327L130 307 140 328 63 361 39 470ZM427 470L408 372Q402 345 365 329L302 308 291 332 366 361 399 470Z\"/>\n<path fill=\"none\" stroke=\"#fdd79c\" stroke-width=\"5\" d=\"M44 471L69 370 143 337M387 470L358 369 283 337\"/>\n<path fill=\"#a24e37\" d=\"M151 241V311L204 380 277 307 266 243Z\"/>\n<path fill=\"#e18a5c\" d=\"M151 272V311L205 370 255 302Q189 321 151 272\"/>\n<path fill=\"#284456\" stroke=\"#102333\" stroke-width=\"4\" d=\"M209 406L105 322 122 267 205 362 291 267 316 321Z\"/>\n<path d=\"M124 277 205 369 291 277M205 369V470\" fill=\"none\" stroke=\"#ff8836\" stroke-width=\"6\"/>\n<path fill=\"#e9eadf\" d=\"M197 383h16v26h-16Z\"/>\n<text x=\"255\" y=\"406\" fill=\"#fffcf1\" font-family=\"Sport, sans-serif\" font-size=\"29\">Biega<tspan fill=\"#ff8035\">My</tspan></text>\n<g class=\"face\">\n<path fill=\"#3c3540\" d=\"M99 145Q66 69 132 38L124 16 171 24Q191 4 258 16L244 26Q336 15 317 145L304 219H119Z\"/>\n<path fill=\"#d0d4cc\" d=\"M104 85Q80 41 156 32L140 16 196 23 222 6 214 19 285 25 257 34Q323 36 314 99Z\"/>\n<path fill=\"#777d82\" d=\"M116 71Q161 38 204 39L178 51 272 33 239 53Q290 49 308 75Z\"/>\n<path fill=\"#ee9563\" d=\"M116 156Q77 126 86 178Q91 209 120 208M296 154Q341 127 328 182Q320 213 292 211\"/>\n<path fill=\"url(#warm)\" d=\"M107 110Q111 46 217 49Q310 52 303 130L292 221Q287 268 230 291L182 290Q123 271 117 221Z\"/>\n<path fill=\"#b85d45\" opacity=\".65\" d=\"M276 97L299 128 290 225Q283 261 238 283L246 259 277 218Z\"/>\n<path fill=\"#f9c48e\" d=\"M120 159L137 123 172 123 148 140 134 196Z\"/>\n<path fill=\"#777d82\" d=\"M104 119L116 183 128 193 126 125ZM298 100L281 185 293 174 310 131Z\"/>\n<path fill=\"#592d26\" d=\"M95 117Q198 87 312 123L310 135Q191 101 99 133Z\"/>\n<path fill=\"url(#stripe)\" d=\"M93 84Q186 50 315 86L314 127Q209 94 95 125Z\"/>\n<path fill=\"#212531\" d=\"M183 99L199 77H210L194 99ZM201 99L217 77H228L212 99Z\"/>\n<g fill=\"none\" stroke=\"#4d3832\" stroke-width=\"10\" stroke-linecap=\"round\" class=\"brows\"><path d=\"M139 146Q157 134 180 143M222 143Q246 132 267 147\"/></g>\n<g class=\"eyes\"><g fill=\"#fff5da\"><ellipse cx=\"161\" cy=\"168\" rx=\"19\" ry=\"14\"/><ellipse cx=\"242\" cy=\"168\" rx=\"19\" ry=\"14\"/></g>\n<g fill=\"#202c39\"><circle cx=\"161\" cy=\"167\" r=\"11\"/><circle cx=\"241\" cy=\"167\" r=\"11\"/></g>\n<g fill=\"white\"><circle cx=\"157\" cy=\"163\" r=\"3.6\"/><circle cx=\"237\" cy=\"163\" r=\"3.6\"/></g></g>\n<path d=\"M201 161 188 193Q202 202 214 194\" fill=\"#dd8056\" stroke=\"#a2513a\" stroke-width=\"3\" stroke-linecap=\"round\"/>\n<path fill=\"#964335\" d=\"M167 223Q201 243 236 222Q206 271 167 223\" class=\"mouth\"/>\n<path fill=\"#fff2db\" d=\"M170 226Q203 235 231 225Q211 246 170 226\"/>\n<path fill=\"#767277\" d=\"M201 207Q188 195 165 211L143 232Q176 235 202 220Q233 240 263 232L239 210Q213 196 201 207\"/>\n<path fill=\"#e5e3d9\" d=\"M201 207Q181 194 155 219L144 225Q173 230 202 215Q228 231 260 226L239 211Q216 196 201 207\"/>\n<path fill=\"#d1cdc3\" d=\"M169 257Q198 277 235 256L218 278 191 278Z\"/>\n<path d=\"M130 178l10 4m122 0 9-5M305 174Q304 218 272 225\" fill=\"none\" stroke=\"#212e3a\" stroke-width=\"4\"/>\n<rect fill=\"#1e2936\" x=\"293\" y=\"143\" width=\"21\" height=\"48\" rx=\"10\"/><rect fill=\"#172334\" x=\"255\" y=\"216\" width=\"27\" height=\"17\" rx=\"8\"/>\n</g></g></svg>\n"
export function portretAlive(host,maly=false){
  const ramka=document.createElement('span')
  ramka.className='pf-alive'
  ramka.setAttribute('aria-hidden','true')
  const id='aw'+crypto.randomUUID()
  const zrodlo=alive.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ').replaceAll('id="','id="'+id).replaceAll('url(#','url(#'+id)
  const svg=new DOMParser().parseFromString(zrodlo.trim(),'image/svg+xml').documentElement
  svg.setAttribute('viewBox','45 4 320 320')
  ramka.append(svg)
  host.prepend(ramka)
  const tryb=()=>{
    ramka.hidden=wybor()==='text'
    ramka.dataset.ruch=String(!maly&&wybor()!=='static')
  }
  tryb()
  return {element:ramka,tryb,stan:s=>{ramka.dataset.stan=s},mow:x=>{ramka.dataset.mowi=String(x)}}
}
